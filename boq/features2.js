/* ============================================================
   v7 FEATURES
   ============================================================ */
let assetsCap=null;
(async()=>{ try{ if(typeof claude!=="undefined"&&claude.use) assetsCap=await claude.use("assets"); }catch(e){} })();

/* ---------- shared: chart tooltip ---------- */
(function(){
  const tip=document.createElement("div"); tip.className="ctip"; tip.hidden=true; document.body.appendChild(tip);
  document.addEventListener("pointermove",e=>{ const el=e.target.closest&&e.target.closest("[data-tip]"); if(!el){ tip.hidden=true; return; }
    tip.textContent=el.getAttribute("data-tip"); tip.hidden=false; const x=Math.min(window.innerWidth-tip.offsetWidth-8,e.clientX+12); tip.style.left=Math.max(8,x)+"px"; tip.style.top=(e.clientY+14)+"px"; });
  document.addEventListener("pointerleave",()=>{ tip.hidden=true; });
})();

/* ============================================================
   12. ACTIVITY LOG
   ============================================================ */
// may: a person who may do this one thing without the right to edit the bill (an accountant who pays) is logged too. "cash" / "payroll" = who may read it on the Building tab
function logAct(action, detail, may){
  if(!db||!uid||!(canWrite||may)||sharedMode||adminViewing) return;
  const e={at:Date.now(),by:profile?profile.username:"",action,detail:String(detail||"").slice(0,180),project:P?P.name:"",projectId:P?P.id:""}; if(typeof may==="string") e.need=may;
  if(P&&projRoot) db.collection(projRoot+"/log").add(e).catch(()=>{});
  db.collection(SPACE()+"/log").add(e).catch(()=>{});
}
// wrap the main write paths so every change is recorded
{
  const _saveItem=saveItem; saveItem=async function(d,id){ const r=await _saveItem(d,id); logAct(id?"Edited item":"Added item",(d.item||"")+" · "+locLabel(Object.assign({},d))); return r; };
  const _delItem=delItem; delItem=async function(id){ const li=items.find(x=>x.id===id); const n=items.length; await _delItem(id); if(items.length<n&&li) logAct("Removed item",li.item+" · "+locLabel(li)); };
  const _createRoom=createRoom; createRoom=async function(d){ const id=await _createRoom(d); logAct("Added room",d.name); return id; };
//@{full
  const _issueCert=issueCert; issueCert=async function(id){ const c=certs.find(x=>x.id===id); const was=c&&c.status; await _issueCert(id); if(c&&was!=="issued"&&c.status==="issued") logAct("Issued certificate","IPC "+c.no+" · "+(c.payP?fmtPair(c.payP):money(c.payable!=null?c.payable:c.due))); };
//@}
  const _wiApply=wiApply; ACT.wiApply=async()=>{ const f=wiFrom,t=wiTo; await _wiApply(); if(wiFrom===t) logAct("Replaced material",(CAT_BY_ID[f]||{}).name+" → "+(CAT_BY_ID[t]||{}).name); };
  const _adj=adjustRates; ACT.adjustRates=async()=>{ await _adj(); logAct("Updated prices","%"); };
}
let actLog=[];
// money in it is read only by those who may open a page it stands on: "a|b" = one of the two rights, "a b" = both. Entries of earlier versions name no right: there the action tells it,
// and an action nobody knows any more that names a sum is for the cash book. LOG_OPEN: everybody in the office reads these, also when a name somebody typed holds a sum ("Safe box 500 USD")
const LOG_CASH=/^(Money received|Receipt deleted|Expense|Expense deleted|Supplier paid|Supplier payment rate changed|Invoice checked|Invoice edited|(Added|Edited) subcontractor|Subcontractor payment( rate changed)?)$/, LOG_PAY=/^((Added|Edited) worker|Wage advance|Advance paid back|Advance rate changed|Worker account (closed|opened again)|Wages paid)$/;
const LOG_AT={"Imported sheet":"cash payroll","Undid import":"cash payroll","Labour payment":"plan|cash","Purchase":"plan|buy|cash","Price check":"buy|priceCheck","Issued certificate":"certs|cash","Payment received":"certs|cash","Updated variation":"certs"};
const LOG_OPEN=/^(Supplier quote|Price from quote|Exchange rate|Re-priced bill|Changed currencies|(Added|Edited|Removed) item|Added room|Saved template|Imported Excel BOQ|Replaced material|Updated prices|AI check of the bill|Added to bill from request|Added variation|Asked the client again|Gave a task|Task .+|(Added|Edited) task|Created tasks from the bill|(Added|Removed) team member|Changed access|RFI (raised|answered)|Material (submitted|decision|request)|(Approved|Rejected) material request|Price check answered|Invoice added|Delivery received|Received into store|Handed out from store|Stock count|Invoices received from the store|Ready to collect|Equipment log|(Added|Edited|Extended|Deleted) guarantee|Guarantee closed|(Edited|Deleted) meeting|Meeting minutes|Updated work status|Daily report|(Confirmed report time|(Corrected|Withdrew|Rejected|Restored) report)|Started site tracking|(Uploaded|Deleted) documents?|New document version|Plan repaired|Doors and windows added to the bill|Wall lengths now .+|Apartments now counted in the wall lengths|Concrete: .+|Created client link|Client link returned to the original project)$/, LOG_SUM=/(IQD|USD|EUR|GBP|TRY|[$€£₺])[\s\u2066-\u2069]*\d|\d[\s\u2066-\u2069]*(IQD|USD|EUR|GBP|TRY|[$€£₺])/;
const logNeed=a=>a.need||(LOG_CASH.test(a.action)?"cash":LOG_PAY.test(a.action)||a.action==="Payment undone"&&!/^IPC /.test(a.detail)?"payroll":LOG_AT[a.action]||(LOG_SUM.test(a.detail)&&!LOG_OPEN.test(a.action)?"cash":""));
//@{full
const logSees=a=>logNeed(a).split(" ").every(k=>!k||k.split("|").some(hasPerm));
//@}
//@{boq
const logSees=a=>!logNeed(a);   // no cash book and no wages in this app
//@}
async function loadActLog(){ const on=here(); let L=[]; try{ const s=await db.collection(projRoot+"/log").get(); L=s.docs.map(d=>d.data()); }catch(e){} if(on()) actLog=L.filter(logSees).sort((a,b)=>b.at-a.at).slice(0,40); }
function activityCard(){
  if(!P.__aloaded){ P.__aloaded=true; loadActLog().then(()=>render()); }
  let s="<div class='card'><div class='card-h'><h3>Recent activity</h3></div>";
  if(!actLog.length) return s+"<p class='hint'>Changes to this project appear here: who did what, and when.</p></div>";
  s+="<ul class='act-list'>"+actLog.slice(0,15).map(a=>"<li><span class='act-dot' aria-hidden='true'></span><div><b>"+h(T(a.action))+"</b> <span>"+h(daysIn(T(a.detail)))+"</span><div class='muted small'>@"+h(a.by)+" · "+h(fmtWhen(a.at))+"</div></div></li>").join("")+"</ul>";
  return s+"</div>";
}
function fmtWhen(ts){ return dayMark(dFmt(ts,{month:"short",day:"numeric"})+" "+dFmt(ts,{hour:"2-digit",minute:"2-digit"})); }

/* ============================================================
   1. AI CHECK OF THE BILL
   ============================================================ */
let aiCheck=null;
function boqDigest(){
  const L=[]; const c=curCode();
  L.push("Project: "+P.name+" | currency "+c+" | location "+(P.location||"Iraq")+" | built area "+fmt(rooms.reduce((s,r)=>s+num(r.floorAreaM2)*roomMult(r),0),1)+" m2 | floors "+floors.length+" | apartments "+units.length);
  rooms.forEach(r=>{ const g=geo(r); const its=items.filter(li=>li.roomId===r.id);
    L.push("ROOM \""+r.name+"\" type="+(r.type||"other")+" at "+locLabel({roomId:r.id})+" area="+fmt(g.A,2)+" perim="+fmt(g.P,2)+" h="+fmt(g.H,2)+" doors="+sumOp(g.doors,()=>1)+" windows="+sumOp(g.wins,()=>1)+" x"+roomMult(r));
    its.forEach(li=>L.push("  - "+li.item+" | "+fmt(liQty(li),2)+" "+li.unit+" | waste "+liWastePct(li)+"% | mat "+fmt(li.unitCost,2)+" "+liCur(li)+" lab "+fmt(li.labourRate,2)+" "+liLabCur(li))); });
  items.filter(li=>!li.roomId).forEach(li=>L.push("GENERAL "+locLabel(li)+": "+li.item+" | "+fmt(liQty(li),2)+" "+li.unit+" | mat "+fmt(li.unitCost,2)+" "+liCur(li)+" lab "+fmt(li.labourRate,2)+" "+liLabCur(li)));
  const t=tenderOf(items.reduce((a,li)=>a+liTotal(li),0));
  L.push("Markups: contingency "+t.cp+"% overhead "+t.op+"% profit "+t.pp+"% | direct "+fmt(t.direct,0)+" tender "+fmt(t.total,0));
  let s=L.join("\n"); if(s.length>60000) s=s.slice(0,60000)+"\n…(truncated)"; return s;
}
async function runAiCheck(){
  if(!sampleCap) return toast("AI isn't available in this view");
  aiCheck={status:"loading"}; render();
  const lang={en:"English",ar:"Arabic (Iraqi construction terms)",ckb:"Sorani Kurdish",tr:"Turkish (construction terms used in Turkey)"}[LANG];
  const prompt="You are a senior quantity surveyor in Iraq reviewing a bill of quantities before it goes to tender. Check it for:\n"+
    "1. items normally needed but missing for each room type (e.g. bathroom without waterproofing, wet-area ceiling, floor drain; rooms without skirting, paint, electrical points; kitchens without cabinets/sink),\n"+
    "2. building items missing at floor/building level (structure, rebar, roof waterproofing, MEP networks) when the project is a floor or building,\n"+
    "3. quantities that do not fit the room size, duplicated items, wrong units,\n"+
    "4. rates that are zero, or clearly too low/high for the Iraqi market in "+curOf(curCode())+" (1 "+curOf("USD")+" = "+fxRate()+" "+curOf("IQD")+"),\n"+
    "5. missing contingency/overhead/profit.\n"+
    "Be specific: name the room or location. Do not invent problems; if something is fine, do not list it.\n"+
    "Return ONLY JSON: {\"score\":0-100 (quality of the bill), \"summary\":string, \"issues\":[{\"severity\":\"high\"|\"medium\"|\"low\",\"where\":string,\"problem\":string,\"fix\":string}]} with at most 25 issues, most important first. Write summary, where, problem and fix in "+lang+".\n\nBILL:\n"+boqDigest();
  try{
    const out=await sampleCap.json(prompt,{modelTier:"complex"});
    aiCheck={status:"ready",score:num(out&&out.score),summary:String(out&&out.summary||""),issues:Array.isArray(out&&out.issues)?out.issues.slice(0,25):[],at:Date.now()};
    logAct("AI check of the bill",aiCheck.issues.length+" issues");
  }catch(e){ aiCheck={status:"error",msg:e&&e.code==="not_granted"?T("Access to Claude was declined for this page."):e&&e.code==="rate_limited"?T("Too many requests right now. Wait a minute and try again."):T("The AI check failed. Try again.")}; }
  render();
}
function aiCheckCard(){
  if(!aiCheck) return "";
  if(aiCheck.status==="loading") return "<div class='card ai-check'><div class='ai-load'><div class='spinner'></div> "+h(T("Claude is reviewing your bill…"))+"</div></div>";
  if(aiCheck.status==="error") return "<div class='card ai-check err'>"+h(aiCheck.msg)+" <button class='btn small ghost' data-act='aiCheckClose'>Dismiss</button></div>";
  const sc=Math.max(0,Math.min(100,aiCheck.score)); const cls=sc>=80?"ok":sc>=55?"warn":"bad";
  let s="<div class='card ai-check'><div class='card-h'><h3>AI check of the bill</h3><button class='icon-btn' aria-label='Close' data-act='aiCheckClose'>×</button></div>"+
    "<div class='ai-head'><div class='score "+cls+"'><b class='num'>"+sc+"</b><span>/100</span></div><p class='notr'>"+h(aiCheck.summary)+"</p></div>";
  if(!aiCheck.issues.length) s+="<p class='hint'>No problems found.</p>";
  else s+="<ul class='issues notr'>"+aiCheck.issues.map(i=>{ const sv=["high","medium","low"].includes(i.severity)?i.severity:"low";
      return "<li class='sev-"+sv+"'><span class='sev'>"+h(T({high:"High",medium:"Medium",low:"Low"}[sv]))+"</span><div><b>"+h(i.where||"")+"</b> — "+h(i.problem||"")+(i.fix?"<div class='fix'>→ "+h(i.fix)+"</div>":"")+"</div></li>"; }).join("")+"</ul>";
  return s+"<p class='hint'>AI review — check its suggestions before acting on them.</p></div>";
}

/* ============================================================
   2. IMPORT AN EXCEL BOQ (optional)
   ============================================================ */
async function onXlsImport(input){
  const file=input.files[0]; input.value=""; if(!file) return;
  if(!await xlsxLib()) return toast("The Excel library didn't load. Check your connection and reload.");
  let wb; try{ wb=XLSX.read(new Uint8Array(await file.arrayBuffer()),{type:"array"}); }catch(e){ return infoBox("Couldn't read this file", h(T("Save it as .xlsx or .xls and try again."))); }
  const sheetRows=n=>XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:""});
  const RE={desc:/desc|item|work|الوصف|البيان|الفقرة|وەسف|بڕگە/i, unit:/^unit|uom|الوحدة|یەکە/i, qty:/qty|quant|الكمية|بڕ/i, rate:/rate|price|unit cost|السعر|سعر|نرخ/i, lab:/labou?r|أجور|عمل|کرێ/i};
  function detect(rows){ for(let i=0;i<Math.min(40,rows.length);i++){ const r=rows[i].map(x=>String(x)); const f=k=>r.findIndex(c=>RE[k].test(c));
      const d=f("desc"), q=f("qty"); if(d>=0&&q>=0) return {hr:i,desc:d,unit:f("unit"),qty:q,rate:f("rate"),lab:f("lab")}; } return {hr:0,desc:1,unit:2,qty:3,rate:4,lab:-1}; }
  let sheet=wb.SheetNames[0]; let rows=sheetRows(sheet); let map=detect(rows);
  const colOpts=(rows,sel)=>{ const hdr=rows[map.hr]||[]; const n=Math.max(...rows.slice(0,60).map(r=>r.length),1); let o="<option value='-1'>—</option>"; for(let i=0;i<n;i++) o+="<option value='"+i+"'"+(i===sel?" selected":"")+">"+String.fromCharCode(65+i)+(hdr[i]!==""&&hdr[i]!=null?" · "+h(String(hdr[i]).slice(0,24)):"")+"</option>"; return o; };
  const m=modalShell("Import an Excel BOQ","<p class='hint'>B.A.B.Y Engineering reads each line with a quantity as an item. Lines with a description but no quantity become trade headings. Imported items go under Building-wide items, priced as in the file.</p><div class='row-fields'><label class='fld'><span>Sheet</span><select id='xsSheet'>"+wb.SheetNames.map(n=>"<option"+(n===sheet?" selected":"")+">"+h(n)+"</option>").join("")+"</select></label><label class='fld w-sm'><span>Header row</span><input id='xsHr' type='number' min='1'></label></div><div class='row-fields' id='xsCols'></div><div id='xsPrev'></div>",{ok:"Import",wide:true});
  const $=q=>m.box.querySelector(q);
  function cols(){ $("#xsHr").value=map.hr+1; $("#xsCols").innerHTML=[["desc","Description"],["unit","Unit"],["qty","Quantity"],["rate","Material rate"],["lab","Labour rate"]].map(([k,l])=>"<label class='fld w-sm'><span>"+h(l)+"</span><select data-col='"+k+"'>"+colOpts(rows,map[k])+"</select></label>").join("");
    $("#xsCols").querySelectorAll("[data-col]").forEach(s=>s.addEventListener("change",()=>{ map[s.dataset.col]=parseInt(s.value,10); prev(); })); prev(); }
  function parse(){ const out=[]; let trade="Imported bill"; rows.slice(map.hr+1).forEach(r=>{ const d=String(r[map.desc]==null?"":r[map.desc]).trim(); if(!d) return; const q=num(String(r[map.qty]).replace(/,/g,""));
      if(q>0) out.push({trade,desc:d.slice(0,200),unit:map.unit>=0?String(r[map.unit]||"").trim()||"-":"-",qty:q,rate:map.rate>=0?num(String(r[map.rate]).replace(/,/g,"")):0,lab:map.lab>=0?num(String(r[map.lab]).replace(/,/g,"")):0});
      else if(d.length<80) trade=d; }); return out; }
  function prev(){ const p=parse(); $("#xsPrev").innerHTML="<p class='hint'><b>"+p.length+"</b> "+h(T("items found"))+", "+[...new Set(p.map(x=>x.trade))].length+" "+h(T("trades"))+".</p>"+(p.length?"<div class='tbl-wrap'><table><thead><tr><th>Trade</th><th>Description</th><th>Unit</th><th class='r'>Qty</th><th class='r'>Rate</th></tr></thead><tbody>"+p.slice(0,8).map(x=>"<tr><td class='small'>"+h(x.trade)+"</td><td>"+h(x.desc)+"</td><td>"+h(x.unit)+"</td><td class='r num'>"+fmt(x.qty,2)+"</td><td class='r num'>"+fmt(x.rate,2)+"</td></tr>").join("")+"</tbody></table></div>":""); }
  $("#xsSheet").addEventListener("change",()=>{ sheet=$("#xsSheet").value; rows=sheetRows(sheet); map=detect(rows); cols(); });
  $("#xsHr").addEventListener("change",()=>{ map.hr=Math.max(0,parseInt($("#xsHr").value,10)-1||0); cols(); });
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  cols();
  m.box.querySelector("[data-ok]").onclick=()=>{ const p=parse(); if(!p.length) return toast("No items found. Check the columns."); m.close();
    guard(async()=>{ toast(T("Importing")+" "+p.length+"…");
      for(const x of p){ const d={itemId:"custom",item:x.desc,unit:x.unit,category:x.trade,surface:"imported",opts:{waste:0},basis:"manual",qtyMode:"manual",quantity:x.qty,unitCost:x.rate,labourRate:x.lab,cur:curCode(),labCur:curCode(),details:file.name,roomId:null,unitId:null,floorId:null,total:r2(x.qty*x.rate)};
        const ref=await pcol("lineItems").add(Object.assign({createdAt:Date.now()},d)); items.push(Object.assign({id:ref.id},d)); }
      logAct("Imported Excel BOQ",file.name+" · "+p.length); await refreshTotals(); render(); toast(p.length+" "+T("items imported")); }); };
}

/* ============================================================
   3. TEMPLATES
   ============================================================ */
let templates=[];
async function loadTemplates(){ try{ const s=await db.collection(SPACE()+"/tpl").get(); templates=s.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)); }catch(e){ templates=[]; } }
const strip=stripId;
// a template saved in one pair of currencies, used in a project with another pair: keep each price only if its currency exists here
function tplCur(li,from){ const fc=projCurs({curs:from}); const map=k=>{ const real=fc[li[k]==="USD"?1:0]; return slotOf(real); };
  if(li.unitCost!=null||li.cur){ const s=map("cur"); if(s) li.cur=s; else { li.unitCost=0; li.cur=curCode(); } }
  if(li.labourRate!=null||li.labCur){ const s=map(li.labCur?"labCur":"cur"); if(s) li.labCur=s; else { li.labourRate=0; li.labCur=curCode(); } }
  if(li.total!=null) li.total=r2(num(li.quantity)*num(li.unitCost)); return li; }
async function saveTemplate(kind, unitId){
  const def = kind==="unit" ? (U(unitId).utype||U(unitId).name) : P.name;
  const f=await openModal({title:kind==="unit"?"Save apartment as template":"Save project as template", ok:"Save template", message:kind==="unit"?"Saves this apartment's rooms, openings and materials so you can add the same apartment to any project.":"Saves all floors, apartments, rooms and materials so you can start new projects from it.", fields:[{name:"name",label:"Template name",value:def}]});
  if(!f) return;
  let data;
  if(kind==="unit"){ const u=U(unitId); const rs=rooms.filter(r=>r.unitId===unitId); const rids=new Set(rs.map(r=>r.id));
    const pl=u.plan||{};   // an apartment that is walls keeps them, with its doors and windows where they stand
    data={curs:cursNow(),unit:Object.assign({name:u.name,utype:u.utype||"",repeat:1},Array.isArray(pl.wl)?{plan:Object.assign({wl:pl.wl,op:pl.op||[],v:pl.v||32},(pl.dims||[]).some(d=>d.wl)?{dims:pl.dims.filter(d=>d.wl)}:{})}:{}),rooms:rs.map(r=>Object.assign(strip(r),{_id:r.id})),items:items.filter(li=>rids.has(li.roomId)||(li.unitId===unitId&&!li.roomId)).map(li=>strip(li))}; }
  else data={curs:cursNow(),project:Object.assign({wallHeightDefault:P.wallHeightDefault,currency:P.currency,fx:P.fx,contPct:P.contPct||0,ohPct:P.ohPct||0,profitPct:P.profitPct||0,scope:P.scope},P.partyDouble===false?{partyDouble:false}:{},P.wallThk?{wallThk:P.wallThk}:{}),
    floors:floors.map(x=>Object.assign(strip(x),{_id:x.id})),units:units.map(x=>Object.assign(strip(x),{_id:x.id})),rooms:rooms.map(x=>Object.assign(strip(x),{_id:x.id})),items:items.map(x=>strip(x))};
  const json=JSON.stringify(data); if(json.length>900000) return infoBox("Template too large","This project is too large to save as one template. Save individual apartments as templates instead.");
  await db.collection(SPACE()+"/tpl").add({name:f.name.trim()||def,kind,createdAt:Date.now(),rooms:(data.rooms||[]).length,data});
  await loadTemplates(); logAct("Saved template",f.name); toast("Template saved");
}
async function addUnitFromTemplate(floorId){
  if(!templates.length) await loadTemplates();
  const list=templates.filter(t=>t.kind==="unit"); if(!list.length) return infoBox("No apartment templates yet","Open an apartment and press “Save as template” first.");
  const f=await openModal({title:"Add apartment from template", ok:"Add apartment", fields:[{name:"tpl",label:"Template",type:"select",value:list[0].id,options:list.map(t=>({value:t.id,label:t.name+" ("+t.rooms+" "+T("rooms")+")"}))},{name:"name",label:"Apartment name",value:"Apartment "+String.fromCharCode(65+units.filter(u=>u.floorId===floorId).length)}]});
  if(!f) return; const t=templates.find(x=>x.id===f.tpl); const d=t.data;
  const uref=await pcol("units").add(Object.assign({},d.unit,{floorId,name:f.name||d.unit.name,sortOrder:units.length,createdAt:Date.now()}));
  units.push(Object.assign({id:uref.id},d.unit,{floorId,name:f.name||d.unit.name}));
  const rmap={};
  for(const r of d.rooms){ const nr=Object.assign({},r,{floorId,unitId:uref.id}); delete nr._id; rmap[r._id]=await createRoom(nr); }
  for(const li0 of d.items){ const n=tplCur(Object.assign({},li0),t.data.curs); if(n.roomId) n.roomId=rmap[n.roomId]||null; else { n.unitId=uref.id; n.floorId=floorId; } if(n.roomId===null && !n.unitId) continue; await saveItem(n); }
  sel={type:"unit",id:uref.id}; await refreshTotals(); render(); toast("Apartment added from template");
}
async function applyProjectTemplate(t){
  const d=t.data; const same=projCurs({curs:d.curs}).join()===cursNow().join(); const pj=Object.assign({},d.project); if(!same){ delete pj.currency; delete pj.fx; }
  await projDoc().update(Object.assign({},pj,{updatedAt:Date.now()})); Object.assign(P,pj);
  const fmap={}, umap={}, rmap={};
  for(const f of d.floors){ const x=Object.assign({},f); delete x._id; const r=await pcol("floors").add(x); fmap[f._id]=r.id; }
  for(const u of d.units){ const x=Object.assign({},u,{floorId:fmap[u.floorId]}); delete x._id; const r=await pcol("units").add(x); umap[u._id]=r.id; }
  for(const rm of d.rooms){ const x=Object.assign({},rm,{floorId:fmap[rm.floorId],unitId:rm.unitId?umap[rm.unitId]:null}); delete x._id; const r=await pcol("rooms").add(x); rmap[rm._id]=r.id; }
  for(const li of d.items){ const x=tplCur(Object.assign({},li),d.curs); if(x.roomId) x.roomId=rmap[x.roomId]; if(x.unitId) x.unitId=umap[x.unitId]; if(x.floorId) x.floorId=fmap[x.floorId]; await pcol("lineItems").add(x); }
}
async function manageTemplates(){
  await loadTemplates();
  const body=templates.length?"<div class='tbl-wrap'><table><thead><tr><th>Template</th><th>Type</th><th class='r'>Rooms</th><th>Saved</th><th></th></tr></thead><tbody>"+templates.map(t=>"<tr><td><b>"+h(t.name)+"</b></td><td>"+h(T(t.kind==="unit"?"Apartment":"Project"))+"</td><td class='r num'>"+(t.rooms||0)+"</td><td class='num small'>"+h(fmtDate(t.createdAt))+"</td><td class='acts'><button class='icon-btn danger' data-deltpl='"+h(t.id)+"' aria-label='Delete'>×</button></td></tr>").join("")+"</tbody></table></div>":"<p class='hint'>No templates yet. Open an apartment or a project and press “Save as template”.</p>";
  const m=modalShell("My templates",body,{ok:"Close",cancel:false,wide:true}); m.box.querySelector("[data-ok]").onclick=m.close; m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  m.box.querySelectorAll("[data-deltpl]").forEach(b=>b.onclick=()=>{ m.close(); guard(async()=>{ await db.doc(SPACE()+"/tpl/"+b.dataset.deltpl).delete(); toast("Template deleted"); manageTemplates(); }); });
}

// past the waiting list, straight to the database. No answer = an error, so a contract can never be "saved" on this phone only
const rawWire=()=>{ if(!navigator.onLine) throw new Error("offline"); return db.__raw||db; };
async function rawSet(path,data){ await withTO(rawWire().doc(path).set(clone(data)),15000); }
async function rawGet(path){ const s=await withTO(rawWire().collection(path).get(),15000); return s.docs.map(d=>Object.assign({id:d.id},d.data())); }
//@{full
/* ============================================================
   5. VARIATION ORDERS   6. FULL PAYMENT CERTIFICATES
   ============================================================ */
let variations=[];
// its earlier versions keep the currencies they were written in (curs)
const voIn=v=>v.hist?Object.assign(v,{hist:v.hist.map(x=>slotsNow(x,cursNow()))}):v;
async function loadVariations(){ const p=P; let L=[], bad=false; try{ L=await getAll("variations"); }catch(e){ bad=true; } if(P!==p) return; variations=L.map(voIn).sort((a,b)=>a.no-b.no); p.__vBad=bad; p.__vOk=true; await conOld(); }
const voCount=()=>variations.map(voNow).filter(Boolean);   // the variations that count in the contract, each in the version that counts
// the client's answer to the variation as it stands now
const voAns=v=>clientDecisions.find(d=>d.type==="vo"&&d.ref===v.id&&ansFits(d,v))||null, voMoney=x=>(x.kind==="omit"?"− ":"")+withCurs(x.curs||cursNow(),()=>moneyIn(x.cur,x.amount)).replace(/ /g,"\u00a0");
// the variation and the client's answers as they are stored now, also when another device changed them. Without a connection: what is on the screen
async function voFresh(v){ const p=P, was=JSON.stringify(v); await Promise.all([p.clientKey?loadDecisions():null,getAll("variations").then(L=>{ const x=L.find(y=>y.id===v.id); if(x&&P===p) Object.assign(v,voIn(x)); }).catch(()=>{})]); return P===p&&JSON.stringify(v)===was; }
const VO_ELSE="Changed on another device. Check the list again.";
// the next free number. Somebody else may have added one since this page read the list
async function voNext(){ let L=[]; if(navigator.onLine&&netOnline) try{ L=await getAll("variations"); }catch(e){ if(!readErr(e)) throw e; } L.forEach(x=>{ if(!variations.some(v=>v.id===x.id)) variations.push(voIn(x)); }); return variations.reduce((a,v)=>Math.max(a,num(v.no)),0)+1; }
async function editVariation(id){
  const v=id?variations.find(x=>x.id===id):null, p=P; if(v){ await voFresh(v); if(P!==p) return; }
  const f=await openModal({title:v?"Edit variation":"New variation order", ok:"Save", fields:[
    {name:"title",label:"Title",value:v?v.title:"",placeholder:"e.g. Extra guard house"},
    {name:"kind",label:"Type",type:"select",value:v?v.kind:"add",options:[{value:"add",label:"Addition (extra work)"},{value:"omit",label:"Omission (work removed)"}]},
    {name:"amount",label:"Amount",type:"number",step:"any",value:v?v.amount:""},curField(v?v.cur:null),
    {name:"ref",label:"Client instruction / reference (optional)",value:v?v.ref||"":""},
    {name:"date",label:"Date",type:"date",value:v?v.date:new Date().toISOString().slice(0,10)},
    {name:"status",label:"Status",type:"select",value:v?voSt(v):"pending",options:[{value:"pending",label:"Pending approval"},{value:"approved",label:"Approved"},{value:"rejected",label:"Rejected"}]}]});
  if(!f||!f.title.trim()) return;
  let data={title:f.title.trim(),kind:f.kind,amount:Math.abs(num(f.amount)),cur:normCur(f.cur),ref:f.ref,date:f.date,status:f.status}; const o={by:profile?profile.username:"",at:Date.now(),sent:!!P.clientKey};
  if(v){ if(!await voFresh(v)){ if(P===p){ render(); toast(T(VO_ELSE),4000); } return; }
    const st=voSt(v), ans=o.ans=voAns(v), ask=voAsk(v,data,!!ans), had=voNow(v); if(ask&&data.status===st) data.status="pending";   // changed work waits again; "approved" counts only when somebody chose it now
    data=voEdit(v,data,o); const now=voNow(Object.assign({},v,data));
    const q=ask&&data.status==="pending"?T(ans||v.clientAt?"The client answered an earlier version. After this change VO {0} waits for approval again.":"After this change VO {0} waits for approval again.").replace("{0}",v.no)+(now?" "+T("Until then the approved version counts: {0}").replace("{0}",voMoney(now)):""):had&&!now?sayT("VO {0} will no longer count in the contract. {1} is taken off.",v.no,voMoney(had)):"";
    if(q&&!await confirmBox("Edit variation",h(q),"Save")) return; if(P!==p) return;
    const amt=voMoney(v)===voMoney(data)?"":voMoney(v)+" → "+voMoney(data)+" · "; await pdoc("variations",v.id).update(data); Object.assign(v,data); logAct("Updated variation","VO "+v.no+" · "+data.title+" · "+amt+T(data.status)); }
  else { data=voEdit(null,data,o); data.no=await voNext(); if(P!==p) return; data.createdAt=Date.now(); const r=await pcol("variations").add(data); variations.push(Object.assign({id:r.id},data)); logAct("Added variation","VO "+data.no+" · "+data.title); }
  scheduleShareSync(); render();
}
// the client refused it and nothing changed: he gets the buttons once more
async function voAgain(id){ const v=variations.find(x=>x.id===id), p=P; if(!v) return; const same=await voFresh(v), ans=voAns(v); if(P!==p) return; if(!same||!ans||voSt(v)!=="pending"){ render(); return toast(T(VO_ELSE),4000); }
  const d=voEdit(v,{title:v.title,kind:v.kind,amount:v.amount,cur:v.cur,status:"pending"},{ans,again:true}); await pdoc("variations",id).update(d); Object.assign(v,d); logAct("Asked the client again","VO "+v.no+" · "+v.title); scheduleShareSync(); render(); toast("Saved"); }
/* ---- the stored contract (OF-1): record "c1" of the collection "contract". It is written once, with the first certificate, and
   counts only while an issued certificate exists. Everything that speaks of the contract asks conSums() or certCalc(). ---- */
let contract=null, conNew=null;   // conNew: this person's opening fixed the contract of an older project; the page says it once
const CON_BAD="The contract and its certificates could not be read. Check the connection and try again. Until then nothing is calculated or issued here.";
const CERT_OLD="Issued with an earlier version. The totals are as issued; the amount of each line was not kept.";
const CERT_LESS="Less the part above the revised contract";
const conBad=()=>!!(P&&(P.__cBad||P.__vBad)), conReady=()=>!!(P&&P.__sOk&&P.__vOk&&!conBad());
const PC=["IQD","USD"], pMap=f=>({IQD:f("IQD"),USD:f("USD")});
const mayCert=()=>baseCanWrite&&!adminViewing&&!sharedMode&&hasPerm("certsEdit");
// a long contract lies in c1 and further pieces of the same size as the site's copy. Their names carry the key of their contract,
// so two offices or a broken connection never mix two contracts; one missing piece = could not be read
const conPart=(key,i)=>"c1_"+key+"_"+i;
function conRead(list){ const c=list.find(x=>x.id==="c1"); if(!c) return null; const lines=(c.lines||[]).slice();
  for(let i=2;i<=num(c.parts,1);i++){ const d=list.find(x=>x.id===conPart(c.key,i)); if(!d) throw new Error("contract: piece "+i+" is missing"); lines.push(...(d.lines||[])); }
  return Object.assign({},c,{lines}); }
async function conSave(root,con){ const CH=600000, parts=[[]]; let n=0;
  con.lines.forEach(l=>{ const k=JSON.stringify(l).length+1; if(n+k>CH&&parts[parts.length-1].length){ parts.push([]); n=0; } parts[parts.length-1].push(l); n+=k; });
  for(let i=parts.length;i>1;i--) await rawSet(root+"/contract/"+conPart(con.key,i),{no:1,part:i,key:con.key,lines:parts[i-1]});
  await rawSet(root+"/contract/c1",Object.assign({},con,{parts:parts.length,lines:parts[0]}));
  const back=conRead(await rawGet(root+"/contract")); if(!back) throw new Error("contract: network, no answer"); return back; }
// the contract that counts, or null (then the contract is today's bill). A record left over from a certificate that was not issued does not count
function conCounts(con,list){ const L=list.filter(c=>c.status==="issued"); return !!con&&L.length>0&&(con.src!=="cert"||L.some(c=>c.ct)); }
const conOn=()=>conCounts(contract,certs)?contract:null;
const conTotal=con=>con.lines.reduce((a,l)=>pAdd(a,l.amtP),pZ());
function billLines(){ const f=tenderOf(1).factor; return aggregateByTrade(boqRows(items)).flatMap(t=>t.lines.map(e=>({k:lineKey(e),trade:t.trade,desc:e.desc,unit:e.unit,q:e.tq,amtP:pMul(e.amtP,f),ids:e.ids}))); }
function conMake(src,cert,ver){ const m=ver?ver.markups||{}:P, mk={contPct:num(m.contPct),ohPct:num(m.ohPct),profitPct:num(m.profitPct)}, f=(1+mk.contPct/100)*(1+mk.ohPct/100)*(1+mk.profitPct/100);
  const L=ver?ver.lines.map(l=>({k:lineKey(l),trade:l.trade,desc:l.desc,unit:l.unit,q:num(l.q),amtP:pMul(lP(l,ver),f),ids:[]})):billLines();
  return Object.assign({no:1,key:oqId(),src,at:Date.now(),by:profile?profile.username:"",certNo:cert.no,curs:cursNow().slice(),currency:curCode(),fx:fxRate(),markups:mk,factor:f,
    terms:{retentionPct:num(cert.retentionPct,5),advancePct:num(cert.advancePct),recoveryPct:num(cert.recoveryPct),taxPct:num(cert.taxPct)},
    lines:L.map((l,i)=>({id:"L"+(i+1),k:l.k,trade:l.trade,desc:l.desc,unit:l.unit,q:l.q,rateP:pMul(l.amtP,l.q>0?1/l.q:0),amtP:l.amtP,ids:l.ids}))},ver?{ver:ver.id,verName:ver.name||""}:{}); }
/* Older projects: issued certificates without a stored contract. The first person who may edit certificates and has a connection stores it.
   A saved version is taken when the first certificate, calculated on it as 3.2.1 did, gives its stored net; otherwise today's bill. */
async function conOld(now){ const p=P, root=projRoot; if(!p||p.convJob||!conReady()||!mayCert()||!isPriceRole()||conOn()||!navigator.onLine||OQ.length||(!now&&!items.length)) return;
  const iss=certs.filter(c=>c.status==="issued"); if(!iss.length) return;
  try{ const live=conRead(await rawGet(root+"/contract")); let con=null;
    if(conCounts(live,certs)){ if(P===p) contract=live; return; }
    const c1=iss[0], t0=num(c1.issuedAt), here=cursNow().join(), V=(await rawGet(root+"/versions")).filter(v=>Array.isArray(v.lines)&&v.lines.length&&projCurs(v).join()===here); if(P!==p) return;
    V.sort((a,b)=>{ const A=num(a.createdAt), B=num(b.createdAt), x=A<=t0, y=B<=t0; return x!==y?(x?-1:1):x?B-A:A-B; });
    for(const v of V){ const k=conMake("old",c1,v); if(k.lines.some(l=>num((c1.pct||{})[l.k])>0&&!pZero(l.amtP))&&conFits(c1,k,k.lines.length*0.005*k.factor)){ con=k; break; } }
    if(!con) con=conMake("old",c1);
    con.old={}; iss.forEach(c=>{ if(!c.sum&&conFits(c,con,con.ver?con.lines.length*0.005*con.factor:0)){ const o=oldSum(c,con); con.old[c.id]={ov:o.ov,gross:o.gross,retention:o.retention}; } });
    const kept=await conSave(root,con); if(P===p){ contract=kept; if(kept.key===con.key) conNew=root; }
  }catch(e){ console.warn("contract",e); } }

const conLines=con=>(con?con.lines:billLines()).map(l=>({key:l.k,trade:l.trade,desc:l.desc,unit:l.unit,amtP:l.amtP}))
  .concat(voCount().filter(v=>v.kind!=="omit").map(v=>({key:"VO-"+v.id,trade:T("Variation orders"),desc:"VO "+v.no+" — "+v.title,unit:"LS",amtP:pOf(v.amount,v.cur),vo:true})));
const conOm=()=>voCount().filter(v=>v.kind==="omit").reduce((a,v)=>pAdd(a,pOf(v.amount,v.cur)),pZ());
function contractLines(){ return conLines(conOn()).map(l=>Object.assign(l,{amt:pv(l.amtP)})); }
/* original, additions, omissions and revised contract; bill = today's bill at tender prices; diff = bill less contract;
   inVo = the difference is work of the approved variations that somebody also entered in the bill. null while the records are not read */
function conSums(){ if(!conReady()) return null; const con=conOn(), om=conOm(), C=contractSum(conLines(con).map(l=>({a:l.amtP,vo:l.vo})),om,con?con.fx:fxRate());
  const bill=pMul(items.length?pots(()=>items.reduce((s,li)=>s+liTotal(li),0)):pZ(),tenderOf(1).factor), diff=con?pAdd(bill,pMul(C.original,-1)):pZ(), vo=pAdd(C.add,pMul(om,-1));
  const inVo=!pZero(diff)&&PC.every(c=>{ const m=CUR_INFO[curOf(c)].min; return diff[c]>=Math.min(0,vo[c])-m&&diff[c]<=Math.max(0,vo[c])+m; });
  return {con,base:C.original,add:C.add,om,rev:C.contract,bill,diff,vo,inVo}; }
// the one sentence under the strip when today's bill and the contract differ
function conNote(C){ let s=""; if(conNew===projRoot&&contract) s+="<p class='hint con-new'>"+h((contract.ver?T("The contract is now fixed at {0}, from the saved version “{1}”: your first certificate fits it. Later changes to the bill no longer change it or your certificates.").replace("{1}",contract.verName):T("The contract is now fixed at {0}, today's bill. Later changes to the bill no longer change it or your certificates.")).replace("{0}",fmtPair(C.base)))+"</p>";
  if(!pZero(C.diff)) s+="<p class='hint con-diff'>"+h([T("Today's bill differs from the contract by {0}.").replace("{0}",fmtPair(C.diff)),pZero(C.vo)?"":T("Approved variations: {0}.").replace("{0}",fmtPair(C.vo)),C.inVo?"":T("To change the contract, add a variation order.")].filter(Boolean).join(" "))+"</p>";
  return s; }

/* ---- certificates: a draft is calculated; an issued one shows the figures stored in it (sum, ov, pp, vos) ---- */
const certNet=c=>c.netP||pOf(c.netToDate,c.cur), certPayP=c=>c.payP||pOf(c.payable!=null?c.payable:c.due,c.cur);
const certBefore=c=>certs.filter(x=>x.id!==c.id&&x.status==="issued"&&x.no<c.no).sort((a,b)=>b.no-a.no||num(b.issuedAt)-num(a.issuedAt))[0]||null;
/* the terms, all "to date". What a draft does not say (never typed on a phone with an older version) is as in the certificate before; a typed 0 stays 0 */
function certTerms(c,prev){ const q=prev||(contract&&contract.terms)||{}, o={}; ["retentionPct","advancePct","recoveryPct","taxPct"].forEach(k=>o[k]=num(c[k]!=null?c[k]:q[k],k==="retentionPct"?5:0));
  [["mos","mosCur"],["penalties","penCur"]].forEach(([k,u])=>{ const f=c[k]!=null?c:q; o[k]=num(f[k]); o[u]=normCur(f[u]); }); return o; }
const termsOf=c=>c.status==="draft"?certTerms(c,certBefore(c)):c;
const certIn=(c0,rows,con)=>{ const c=Object.assign({},c0,termsOf(c0)); return {lines:rows.map(r=>({a:r.amtP,pc:num((c.pct||{})[r.key]),vo:r.vo})),om:conOm(),fx:con?con.fx:fxRate(),ret:num(c.retentionPct,5),adv:num(c.advancePct),rec:num(c.recoveryPct),tax:num(c.taxPct),mos:pOf(c.mos,c.mosCur),pen:pOf(c.penalties,c.penCur)}; };
// tax taken so far: a correction downwards gives at most this back. An older certificate did not store its tax: amount due less payable
const certTax=c=>{ const p=certBefore(c); return c.sum&&c.sum.tax?c.sum.tax:pAdd(pAdd(certNet(c),pMul(p?certNet(p):pZ(),-1)),pMul(certPayP(c),-1)); };
const taxBefore=c=>certs.filter(x=>x.id!==c.id&&x.status==="issued"&&x.no<c.no).reduce((a,x)=>pAdd(a,certTax(x)),pZ());
// what the client keeps for good on the issued certificates: the tax of each one and the penalties, which are a total to date on the last one
function certHeld(){ const L=certs.filter(c=>c.status==="issued"), z=L.reduce((a,c)=>!a||num(c.no)>num(a.no)?c:a,null); return L.reduce((a,c)=>pAdd(a,certTax(c)),z?Object.assign(pZ(),z.sum&&z.sum.penalties||pOf(z.penalties,z.penCur)):pZ()); }
const oldSum=(c,con)=>certSum(Object.assign(certIn(c,conLines(con),con),{old:true}));   // as 3.2.1 calculated it: without the limit
const near=(a,b,more)=>PC.every(k=>Math.abs(num(a[k])-num(b[k]))<=Math.max(2*CUR_INFO[curOf(k)].min,num(more))+1e-6);
const conFits=(c,con,more)=>near(oldSum(c,con).netToDate,certNet(c),more);
// the variations of the previous certificate with the value they had there
const vosOf=c=>!c?[]:c.vos||voCount().concat(variations.filter(v=>!voNow(v))).filter(v=>num((c.pct||{})["VO-"+v.id])>0).map(v=>({id:v.id,no:v.no,title:v.title,kind:v.kind,amount:v.amount,cur:v.cur,pc:Math.min(100,num(c.pct["VO-"+v.id]))}));
function certPairs(c,con0){ const con=con0||conOn(), prev=certBefore(c), done=c.status==="issued", VT=T("Variation orders"), pct=c.pct||{}, cl=v=>Math.min(100,Math.max(0,num(v)));
  const row=(l,pc,pp,pvP)=>{ const vP=pMul(l.amtP,pc/100); pvP=pvP||pMul(l.amtP,pp/100); return Object.assign({},l,{pc,pp,vP,pvP,perP:pAdd(vP,pMul(pvP,-1))}); };
  if(done&&c.sum){ const pp=c.pp||{}, S=pMap(()=>0), sum={}; ["work","less","mos","gross","retention","advance","advRec","penalties","netToDate","prevNet","due","tax","payable","original","add","om","contract"].forEach(k=>sum[k]=Object.assign({},S,c.sum[k]));
    const rows=(contract||{lines:[]}).lines.map(l=>row({key:l.k,trade:l.trade,desc:l.desc,unit:l.unit,amtP:l.amtP},cl(pct[l.k]),cl(pp[l.k])));
    (c.vos||[]).filter(v=>v.kind!=="omit").forEach(v=>rows.push(row({key:"VO-"+v.id,trade:VT,desc:"VO "+v.no+" — "+v.title,unit:"LS",amtP:v.out?pZ():pOf(v.amount,v.cur),vo:true},cl(v.pc),cl(v.pp),v.pvP)));
    const w=rows.reduce((a,r)=>pAdd(a,r.vP),pZ());   // a copy made by 3.2.1 has no contract in it: a contract stored again later may be another one
    return {rows,S:sum,ov:num(c.ov),lines:!conBad()&&!!contract&&near(w,sum.work),sums:true}; }
  const L=conLines(con), pvs=vosOf(prev), rows=L.map(l=>{ const o=l.vo&&pvs.find(v=>"VO-"+v.id===l.key); return row(l,cl(pct[l.key]),l.vo?(o?cl(o.pc):0):prev?cl((prev.pct||{})[l.key]):0,o?pMul(pOf(o.amount,o.cur),cl(o.pc)/100):null); });
  if(!done){ // a variation that was certified and no longer counts keeps its row, with its value taken back
    pvs.filter(v=>num(v.pc)>0&&!L.some(l=>l.key==="VO-"+v.id)).forEach(v=>rows.push(Object.assign(row({key:"VO-"+v.id,trade:VT,desc:"VO "+v.no+" — "+v.title,unit:"LS",amtP:pZ(),vo:true},0,cl(v.pc),pMul(pOf(v.amount,v.cur),cl(v.pc)/100)),{out:v})));
    const S=certSum(Object.assign(certIn(c,rows,con),{prevNet:prev?certNet(prev):pZ(),taxBefore:taxBefore(c)})); return {rows,S,ov:S.ov,lines:!conBad(),sums:!conBad()}; }
  // issued by an earlier version: net and payable as stored; the lines only when they still give that net
  const S=oldSum(c,con), kept=con&&con.old&&con.old[c.id], ok=!conBad()&&conFits(c,con,con&&con.ver?con.lines.length*0.005*con.factor:0), net=certNet(c), pay=certPayP(c), pn=prev?certNet(prev):pZ(), ret=num(c.retentionPct,5)/100;
  Object.assign(S,{netToDate:net,prevNet:pn,due:pAdd(net,pMul(pn,-1)),payable:pay}); S.tax=pAdd(S.due,pMul(pay,-1)); if(kept) Object.assign(S,{gross:kept.gross,retention:kept.retention});
  else if(!ok) S.retention=ret<1&&!num(c.recoveryPct)&&!num(c.penalties)?pMul(net,ret/(1-ret)):null;   // net = gross less retention: that much is still known
  return {rows:ok?rows:rows.concat(Object.keys(pct).filter(k=>num(pct[k])>0&&k.split("|").length>2&&!rows.some(r=>r.key===k)).map(k=>{ const a=k.split("|"); return row({key:k,trade:a[0],desc:a.slice(1,-1).join("|"),unit:a[a.length-1],amtP:pZ()},cl(pct[k]),prev?cl((prev.pct||{})[k]):0); })),S,ov:kept?num(kept.ov):ok?S.ov:null,lines:ok,sums:ok}; }
/* what every screen and paper reads. lines = the amounts of the lines are known; sums = also work, gross, retention... (else only net, previous, due, tax, payable);
   overall = null when the % complete is not known. Amounts in the currency of the moment (POT), as before. */
function certCalc(c){ const K=certPairs(c), S=K.S, k={rows:K.rows.map(r=>Object.assign({},r,{amt:pv(r.amtP),v:pv(r.vP),pv:pv(r.pvP),period:pv(r.perP)})),ret:num(termsOf(c).retentionPct,5)/100,overall:K.ov,lines:K.lines,sums:K.sums};
  ["work","less","mos","gross","retention","advance","advRec","penalties","netToDate","prevNet","due","tax","payable","contract","original"].forEach(f=>k[f]=S[f]?pv(S[f]):null); k.toDate=k.gross; k.left=K.sums?pMap(x=>Math.max(0,num(S.contract[x])-num(S.work[x]))):null; k.vt={add:pv(S.add),om:pv(S.om)}; return k; }
/* ---- what the client paid: certificates and their receipts together (certStates). Every screen, paper and message asks here ---- */
const PAY_BAD="The payments could not be read. Try again with a connection.", PAY_HAND="IPC {0} was marked as paid by hand. With this receipt only {1} counts as received, and {2} is still owed.";
const payBad=()=>!!(P&&P.__rBad), payBadCard=()=>"<div class='card con-bad pay-bad'><p>"+h(T(PAY_BAD))+"</p><button class='btn small' data-act='payRetry'>"+h(T("Try again"))+"</button></div>";
const certStOf=(C,R)=>certStates(C.filter(c=>c.status==="issued").map(c=>({id:c.id,no:c.no,paidAt:c.paidAt,paidBy:c.paidBy,payP:certPayP(c)})),R,cursNow()), certSt=()=>certStOf(certs,receipts);
const sayT=(s,...a)=>T(s).replace(/\{(\d)\}/g,(m,i)=>a[i]);
const PAY_WORD={open:"Waiting for payment",part:"Part paid",paid:"Paid",none:"Nothing to pay"}, FAVOUR="In the client's favour: {0}";
const payWord=(k,say)=>k.st==="credit"?(say||sayT)(FAVOUR,fmtPair(k.credit)):(say||sayT)(PAY_WORD[k.st]);
// the sentences under it. say(template, ...values) writes them in one language, or in two for Excel
function payLines(k,say){ const L=[], s=say||sayT, f=fmtPair;
  if(k.lost) L.push(s("Marked as paid in an earlier version, but there is no receipt. {0} is still owed.",f(k.rest))); else if(k.was) L.push(s("Marked as paid in an earlier version, but the receipts come to {0}. {1} is still owed.",f(k.got),f(k.rest))); else if(k.st==="part") L.push(s("{0} received, {1} still owed",f(k.got),f(k.rest)));
  if(k.st==="paid"&&!pZero(k.over)) L.push(s("Paid. {0} more than asked.",f(k.over)));
  if(!pZero(k.cov)) L.push(k.st==="open"&&!k.lost?s("{0} in the client's favour on another certificate was taken off. {1} is still owed.",f(k.cov),f(k.rest)):s("{0} in the client's favour on another certificate was taken off.",f(k.cov)));
  PC.forEach(c=>{ if(k.noRate[c]>0) L.push(s("{0} is not counted: no exchange rate is stored with it.",moneyIn(c,k.noRate[c]))); }); return L; }
// the chip of the heading and, for those who may, "Mark as paid"
function payChip(c,k,mayPay){ const w=h(payWord(k)), at=k.at?" "+h(fmtDate(k.at)):"", act=" data-act='certPaid' data-id='"+h(c.id)+"'";
  if(k.st==="paid") return mayPay&&(k.hand||!pZero(k.got))?"<button class='chip ok paid-chip'"+act+(k.hand?" title='"+h(T("Mark as not paid"))+"'":"")+">✓ "+w+at+"</button>":"<span class='chip ok'>✓ "+w+at+"</span>";
  if(k.st==="credit"||k.st==="none") return "<span class='chip'>"+w+"</span>";
  return (k.st==="part"||!mayPay?"<span class='chip warn'>"+w+"</span>":"")+(mayPay?"<button class='btn small'"+act+">"+h(T("Mark as paid"))+"</button>":""); }
// what an issued certificate keeps beside its %: its own figures, so that nothing can change them any more. netP ... payable are read by older versions
function certPatch(c,K){ const S=K.S, sum={}; Object.keys(S).forEach(f=>{ if(f!=="ov") sum[f]=pR(S[f]); }); const pp={}; K.rows.forEach(r=>{ if(!r.vo&&r.pp) pp[r.key]=r.pp; });
  const vos=voCount().map(v=>{ const r=K.rows.find(x=>x.key==="VO-"+v.id)||{pc:0,pp:0,pvP:pZ()}; return {id:v.id,rev:v.rev,no:v.no,title:v.title,kind:v.kind==="omit"?"omit":"add",amount:num(v.amount),cur:normCur(v.cur),pc:r.pc,pp:r.pp,pvP:pR(r.pvP)}; })
    .concat(K.rows.filter(r=>r.out).map(r=>({id:r.out.id,rev:r.out.rev||1,no:r.out.no,title:r.out.title,kind:"add",amount:num(r.out.amount),cur:normCur(r.out.cur),pc:0,pp:r.pp,pvP:pR(r.pvP),out:true})));
  const pct=Object.assign({},c.pct); pctLost(c).forEach(k=>delete pct[k]);   // named on the draft; the next certificate does not name them again. The % go along always: they belong to the figures, whatever another device has typed into the draft
  return {...termsOf(c),pct,status:"issued",issuedAt:Date.now(),cur:curCode(),netP:pR(S.netToDate),payP:pR(S.payable),netToDate:r2(pv(S.netToDate)),toDate:r2(pv(S.gross)),due:r2(pv(S.due)),payable:r2(pv(S.payable)),
    ct:"c1",by:profile?profile.username:"",byName:profile?profile.name||"":"",fxAt:fxRate(),sum,ov:Math.round(K.ov*1e4)/1e4,pp,vos}; }
// the certificate before this draft was issued by an earlier version on another bill: what of the net to date comes from the bill alone
function certShift(c){ const con=conOn(), prev=certBefore(c); if(c.status!=="draft"||!con||!prev||prev.sum||(con.old||{})[prev.id]||conBad()) return null;
  const d=pAdd(oldSum(prev,con).netToDate,pMul(certNet(prev),-1)); return pZero(d)?null:d; }
// certified percentages of a draft whose work has no line any more (deleted, or renamed where the draft was not at hand)
function pctLost(c){ const L=new Set(conLines(conOn()).map(l=>l.key)); return Object.keys(c.pct||{}).filter(k=>num(c.pct[k])>0&&k.slice(0,3)!=="VO-"&&!L.has(k)); }
// the money rows that only some certificates have, the same on every paper
const pPart=(p,s)=>pMap(c=>Math.max(0,s*num(p[c])));
const taxCut=K=>pPart(pk(K,"tax"),1), taxBack=K=>pPart(pk(K,"tax"),-1);
/* Before the contract is stored the certificate is a draft on today's bill: when a line gets another key, its % goes along (pctMove).
   keyWas = the line of every entry as the draft last knew it. While the certificates cannot be read it stays, and the next change tries again. */
let keyWas=null; const keysOf=rows=>{ const o={}; rows.forEach(x=>o[x.li.id]=lineKey(x)); return o; };
async function pctFollow(){ const p=P; if(!p||!canWrite||sharedMode||adminViewing||!keyWas) return; const was=keyWas, rows=boqRows(items), now=keysOf(rows);
  if(!Object.keys(now).some(id=>was[id]!=null&&was[id]!==now[id])){ keyWas=now; return; }
  if(p.__sq) await p.__sq; if(P===p&&(!p.__sOk||p.__cBad)) await loadSite(); if(P!==p||p.__cBad) return;
  let moved=false; if(!conOn()) for(const x of certs.filter(c=>c.status==="draft")){ let c; try{ c=await certNow(x.id); }catch(e){ if(e.code!=="issued") throw e; oweReload(); continue; } const pct=pctMove(was,rows.map(x=>({id:x.li.id,key:now[x.li.id],amt:x.amtP.IQD+x.amtP.USD*fxRate()})),c.pct); if(!pct) continue; await certLines(c,pct); moved=true; }
  keyWas=now; if(moved) setTimeout(()=>toast(T("The certified % of this work moved with it to the draft certificate."),5000),2600); }   // after the message of the change itself
{ const _s=loadSite; loadSite=function(){ const p=P, q=_s(); if(p) p.__sq=q.catch(()=>{}); return q; }; }
{ const _l=loadProjectData; loadProjectData=async function(){ keyWas=null; await _l(); keyWas=keysOf(boqRows(items)); }; }
{ const _r=refreshTotals; refreshTotals=async function(){ await _r(); try{ await pctFollow(); }catch(e){ console.warn("certified %",e); } }; }
ACT.certLost=async d=>{ const c=await certNow(d.id), pct=Object.assign({},c.pct); pctLost(c).forEach(k=>delete pct[k]); await certLines(c,pct); render(); };
let siteCanWrite=true; // the person's own right to change the bill, before the certificate roles' override (features3.js)
function renderSite(){
  if(!P.__sloaded){ P.__sloaded=true; Promise.all([loadSite(),loadVariations()]).then(()=>{ certSel=certs.length?certs[certs.length-1].id:null; render(); }); }
  let s="<div class='toolbar'><div class='grow'><h2 class='sec-h'>Progress & payments</h2><p class='hint'>Record work done each month. B.A.B.Y Engineering prices it at your tender rates (including overheads and profit) and produces the interim payment certificate.</p></div>"+
    (canWrite&&conReady()&&!certs.find(c=>c.status==="draft")?"<button class='btn' data-act='newCert'>New payment certificate</button>":"")+"</div>";
  if(!P.__sOk||!P.__vOk) return s+"<div class='loading'><div class='spinner'></div> "+h(T("Loading…"))+"</div>";
  // contract sum + variations
  const VS=conSums();
  if(!VS) s+="<div class='card con-bad'><p>"+h(T(CON_BAD))+"</p><button class='btn small' data-act='conRetry'>"+h(T("Try again"))+"</button></div>";
  else s+="<div class='sum-strip'><div><span>Original contract</span><b class='num'>"+fmtPair(VS.base)+"</b></div><div><span>Approved additions</span><b class='num'>+ "+fmtPair(VS.add)+"</b></div><div><span>Approved omissions</span><b class='num'>"+fmtNeg(VS.om)+"</b></div><div><span>Revised contract</span><b class='num'>"+fmtPair(VS.rev)+"</b></div></div>"+conNote(VS);
  s+="<div class='card'><div class='card-h'><h3>Variation orders</h3>"+(canWrite?"<button class='btn small' data-act='newVO'>+ Variation order</button>":"")+"</div>";
  if(!variations.length) s+="<p class='hint'>Record extra work or omissions instructed by the client. Approved additions appear in the payment certificates.</p>";
  else{ s+="<div class='tbl-wrap'><table><thead><tr>"+thNo()+"<th>Title</th><th>Type</th><th>Reference</th><th>Date</th><th class='r'>Amount</th><th>Status</th><th></th></tr></thead><tbody>";
    variations.forEach(v=>{ s+="<tr><td class='num'>VO "+v.no+"</td><td><b>"+h(v.title)+"</b></td><td>"+h(T(v.kind==="omit"?"Omission":"Addition"))+"</td><td class='small'>"+h(v.ref||"")+"</td><td class='num small'>"+h(dayTx(v.date))+"</td><td class='r num'>"+(v.kind==="omit"?"− ":"+ ")+nat(v.amount,v.cur)+"</td><td><span class='chip "+({approved:"ok",rejected:"bad"}[voSt(v)]||"warn")+"'>"+h(T({approved:"Approved",rejected:"Rejected"}[voSt(v)]||"Pending approval"))+"</span>"+(voSt(v)!=="approved"&&voNow(v)?"<span class='vo-ok muted small'>"+h(T(voSt(v)==="rejected"?"The version approved before still counts: {0}":"Until then the approved version counts: {0}").replace("{0}",voMoney(voNow(v))))+"</span>":"")+"</td><td class='acts'>"+(canWrite?"<button class='icon-btn' title='Edit' data-act='editVO' data-id='"+h(v.id)+"'>✎</button>":"")+"</td></tr>"; });
    s+="</tbody></table></div>"; }
  s+="</div>";
  if(certs.length){
    s+="<div class='cert-tabs'>"+certs.map(c=>"<button class='"+(c.id===certSel?"on":"")+"' data-act='certSel' data-id='"+h(c.id)+"'>IPC "+c.no+(c.status==="draft"?" · "+T("draft"):"")+"</button>").join("")+"</div>";
    const c=certs.find(x=>x.id===certSel)||certs[certs.length-1]; const k=certCalc(c); const draft=c.status==="draft"&&canWrite; const mayPay=siteCanWrite&&isPriceRole(), pay=payBad()?null:certSt().by[c.id]; const t=termsOf(c), before=certBefore(c), isDraft=c.status==="draft";
    const fi=(key,label,val,step)=>"<label class='fld w-sm'><span>"+h(label)+"</span><input type='"+(key==="date"?"date":"number")+"' step='"+(step||"0.5")+"' value='"+h(val)+"' data-chg='certField' data-k='"+key+"' data-id='"+h(c.id)+"'"+(draft?"":" disabled")+"></label>";
    const fiC=(key,ck,label,val)=>"<label class='fld w-sm'><span>"+h(label)+"</span><span class='cur-pair'><input type='number' step='any' value='"+h(val)+"' data-chg='certField' data-k='"+key+"' data-id='"+h(c.id)+"'"+(draft?"":" disabled")+">"+curSel(null,t[ck]," data-chg='certCur' data-k='"+ck+"' data-id='"+h(c.id)+"'"+(draft?"":" disabled"))+"</span></label>";
    s+="<div class='card'><div class='card-h'><h3>Interim payment certificate No. "+c.no+"</h3><div class='btn-row'>"+(draft?"<button class='btn small' data-act='issueCert' data-id='"+h(c.id)+"'>Issue certificate</button><button class='btn small danger-ghost' data-act='delCert' data-id='"+h(c.id)+"'>Delete draft</button>":"<span class='chip ok'>Issued "+h(fmtDate(c.issuedAt))+"</span>"+(pay?payChip(c,pay,mayPay):""))+(canExport?"<button class='btn small ghost' data-act='printCert' data-id='"+h(c.id)+"'>"+ICO.print+h(T("Print / PDF"))+"</button><button class='btn small ghost' data-act='exportCert' data-id='"+h(c.id)+"'>Export to Excel</button>":"")+(canWrite&&isPriceRole()?"<button class='btn small ghost wa-b' data-act='waCert' data-id='"+h(c.id)+"'>"+ICO.wa+"WhatsApp</button>":"")+"</div></div>"+(c.status!=="issued"?"":pay?payLines(pay).map(x=>"<p class='hint cert-pay"+(pay.st==="part"?" warn-t":"")+"'>"+h(x)+"</p>").join(""):"<p class='hint warn-t cert-pay'>"+h(T(PAY_BAD))+" <button class='btn small ghost' data-act='payRetry'>"+h(T("Try again"))+"</button></p>")+
      (k.overall==null?"":"<div class='progress-bar' role='img' aria-label='"+fmt(k.overall,1)+"%'><i style='width:"+Math.min(100,k.overall).toFixed(1)+"%'></i><span class='num'>"+fmt(k.overall,1)+"% "+T("complete")+"</span></div>")+(c.status==="issued"&&!k.lines&&!conBad()?"<p class='hint cert-old'>"+h(T(CERT_OLD))+"</p>":"")+(c.status==="draft"&&siteProgOn()?"<p class='hint'>"+h(T("Site reports: {0}% done.").replace("{0}",fmt(projProgress(),0)))+"</p>":"")+
      "<div class='row-fields'>"+fi("date","Date",c.date||"")+fi("retentionPct","Retention %",num(t.retentionPct,5))+fi("advancePct","Advance payment % of contract",num(t.advancePct))+fi("recoveryPct","Advance recovery % per certificate",num(t.recoveryPct))+fiC("mos","mosCur","Materials on site",num(t.mos))+fiC("penalties","penCur","Delay penalties to date",num(t.penalties))+fi("taxPct","Tax deducted %",num(t.taxPct))+"</div>"+
      (isDraft&&before&&["advancePct","recoveryPct","mos","penalties","taxPct"].some(f=>num(before[f]))?"<p class='hint cert-terms'>"+h(T("The terms are taken over from IPC {0}. Penalties and materials on site are totals to date.").replace("{0}",before.no))+"</p>":"")+(isDraft&&k.sums&&k.vt.om?"<p class='hint cert-om'>"+h(T("Work was removed from the contract. Leave its lines at what was built. On the last certificate set every line to 100 %: the total stops at the new contract."))+"</p>":"")+
      ((L=>L.length?"<p class='hint warn-t cert-lost'>"+h(T("This certified work has no line any more: {0}. Enter its % at the line where the work stands now.").replace("{0}",L.map(x=>T(x.split("|").slice(1,-1).join("|"))+" ("+fmt(num(c.pct[x]),1).replace(/\.0$/,"")+"%)").join(", ")))+(draft?" <button class='btn small ghost' data-act='certLost' data-id='"+h(c.id)+"'>"+h(T("Done"))+"</button>":"")+"</p>":"")(isDraft&&k.sums?pctLost(c):[]))+
      "<div class='tbl-wrap'><table class='cert'><thead><tr><th>Item</th><th class='r'>Contract amount</th><th class='r'>Previous %</th><th class='r'>Complete to date %</th><th class='r'>Value to date</th><th class='r'>This period</th></tr></thead><tbody>";
    let lastT=null;
    const K=pots(()=>certCalc(c)); const rp=(i,f)=>k.lines?cellPair({IQD:K.IQD.rows[i][f],USD:K.USD.rows[i][f]}):"—";
    k.rows.forEach((r,ri)=>{ if(r.trade!==lastT){ lastT=r.trade; s+="<tr class='bill-h'><td colspan='6'>"+h(r.trade)+"</td></tr>"; }
      s+="<tr><td>"+h(r.desc)+" <span class='muted small'>"+h(r.unit)+"</span></td><td class='r num'>"+rp(ri,"amt")+"</td><td class='r num muted'>"+fmt(r.pp,1)+"%</td><td class='r'>"+(draft?"<input class='pct-in num' type='number' min='0' max='100' step='5' value='"+h(r.pc)+"' data-chg='certPct' data-id='"+h(c.id)+"' data-key='"+h(r.key)+"' aria-label='%'>":"<span class='num'>"+fmt(r.pc,1)+"%</span>")+"</td><td class='r num'>"+rp(ri,"v")+"</td><td class='r num strong'>"+rp(ri,"period")+"</td></tr>"; });
    const row=(l,v,neg,sub)=>{ const pp=typeof v==="string"?pk(K,v):v; return "<div class='tg-row'><span>"+h(T(l))+"</span><span class='num muted'>"+(sub||"")+"</span><b class='num'>"+(neg?fmtNeg(pp):fmtPair(pp))+"</b></div>"; };
    const shift=certShift(c);
    s+="</tbody></table></div><div class='tender-grid cert-sum'>"+(!k.sums?"":
      row("Value of work done to date","work")+(k.mos?row("Materials on site","mos"):"")+(k.less?row(CERT_LESS,"less",true):"")+row("Gross value to date","gross")+
      row("Less retention","retention",true,fmt(k.ret*100,1)+"%")+(k.advRec?row("Less advance payment recovered","advRec",true,fmtPair(pk(K,"advance"))):"")+(k.penalties?row("Less delay penalties","penalties",true):""))+
      (c.status==="draft"&&!k.sums?"":row("Net value to date","netToDate")+row("Less previously certified","prevNet",true)+row("Amount due before tax","due")+(pZero(taxCut(K))?"":row("Less tax",taxCut(K),true,fmt(num(t.taxPct),1)+"%"))+(pZero(taxBack(K))?"":row("Tax given back",taxBack(K)))+
      "<div class='tg-row total'><span>"+h(T("Amount payable this certificate"))+"</span><span></span><b class='num'>"+fmtPair(pk(K,"payable"))+"</b></div>")+(shift?"<p class='hint con-shift'>"+h(T("{0} of this comes from the changed bill, not from new work.").replace("{0}",fmtPair(shift)))+"</p>":"")+(isDraft&&k.sums&&k.vt.om?"<p class='hint cert-left'>"+h(T("Still to certify: {0}").replace("{0}",fmtPair(k.left)))+"</p>":"")+"</div></div>";
  } else if(VS) s+="<div class='empty-card'><h3>No certificates yet</h3><p>Start the first one when work begins on site.</p></div>";
  // actual costs
  const rows=boqRows(items); const trades=aggregateByTrade(rows);
  const est={}; trades.forEach(t=>est[t.trade]=t.amt); const act={}; actuals.forEach(a=>act[a.trade]=(act[a.trade]||0)+dvx(a.amount,a.cur,a.fx)); const estP={}; trades.forEach(t=>estP[t.trade]=t.amtP); const actP={}; actuals.forEach(a=>actP[a.trade]=pAdd(actP[a.trade]||pZ(),pOf(a.amount,a.cur)));
  const all=[...new Set(Object.keys(est).concat(Object.keys(act)))];
  s+="<div class='card'><div class='card-h'><h3>Actual costs against estimate</h3>"+(canWrite?"<button class='btn small' data-act='addActual'>+ Record a purchase or payment</button>":"")+"</div>";
  if(all.length){
    s+="<div class='tbl-wrap'><table><thead><tr><th>Trade</th><th class='r'>Estimate (direct)</th><th class='r'>Actual to date</th><th class='r'>Remaining</th><th>Used</th></tr></thead><tbody>";
    all.forEach(t=>{ const e=est[t]||0, a=act[t]||0, pct=e>0?a/e*100:(a>0?999:0); const eP=estP[t]||pZ(), aP=actP[t]||pZ();
      s+="<tr><td>"+h(t)+"</td><td class='r num'>"+cellPair(eP)+"</td><td class='r num'>"+cellPair(aP)+"</td><td class='r num "+(e-a<0?"up":"")+"'>"+cellPair(pAdd(eP,pMul(aP,-1)))+"</td><td><span class='mini-bar "+(pct>100?"over":pct>85?"near":"")+"'><i style='width:"+Math.min(100,pct).toFixed(0)+"%'></i></span> <span class='num small'>"+(pct>=999?"—":fmt(pct,0)+"%")+"</span></td></tr>"; });
    const teP=Object.values(estP).reduce(pAdd,pZ()), taP=Object.values(actP).reduce(pAdd,pZ());
    s+="</tbody><tfoot><tr><td>Total</td><td class='r num'>"+cellPair(teP)+"</td><td class='r num'>"+cellPair(taP)+"</td><td class='r num'>"+cellPair(pAdd(teP,pMul(taP,-1)))+"</td><td></td></tr></tfoot></table></div><p class='hint'>"+h(T("The two currencies are kept apart. The “used” bar converts each payment at the exchange rate entered with it."))+"</p>";
  }
  if(actuals.length){
    s+="<h4 class='sub-h'>Recorded costs</h4><div class='tbl-wrap'><table><thead><tr><th>Date</th><th>Trade</th><th>Description</th><th>Supplier</th><th class='r'>Amount</th><th></th></tr></thead><tbody>";
    actuals.forEach(a=>{ s+="<tr><td class='num small'>"+h(dayTx(a.date))+"</td><td>"+h(a.trade)+"</td><td>"+h(a.desc)+"</td><td>"+h(a.supplier||"")+"</td><td class='r num'>"+nat(a.amount,a.cur)+fxNote(a)+"</td><td class='acts'>"+(canWrite?"<button class='icon-btn danger' title='Delete' data-act='delActual' data-id='"+h(a.id)+"'>×</button>":"")+"</td></tr>"; });
    s+="</tbody></table></div>";
  } else s+="<p class='hint'>Record what you actually spend per trade to see where the project is over or under budget.</p>";
  return s+"</div>";
}
async function exportCert(id){
  if(!downloadsCap) return toast("Downloads aren't available in this view"); if(conBad()||payBad()) return toast(T(conBad()?CON_BAD:PAY_BAD)); if(!await xlsxLib()) return toast("The Excel library didn't load. Check your connection and reload."); const am=v=>k.lines?r2(v):"—";
  const c=certs.find(x=>x.id===id); const k=certCalc(c); const K=pots(()=>certCalc(c)); const L2=LANG==="ckb"?"ckb":"ar"; const bi=x=>x+" / "+trTo(x,L2,true);
  const aoa=xlsBrandRows(P.name).concat([[bi("Interim payment certificate No. {0}".replace("{0}",c.no)),"",bi("Date")+": "+dayTx(c.date)],[],[bi("Trade"),bi("Item"),bi("Unit"),bi("Contract amount")+" "+curOf("IQD"),bi("Contract amount")+" "+curOf("USD"),bi("Previous %"),bi("Complete to date %"),bi("Value to date")+" "+curOf("IQD"),bi("Value to date")+" "+curOf("USD"),bi("This period")+" "+curOf("IQD"),bi("This period")+" "+curOf("USD")]]);
  k.rows.forEach((r,i)=>{ const a=K.IQD.rows[i], b=K.USD.rows[i]; aoa.push([r.trade,r.desc,r.unit,am(a.amt),am(b.amt),r.pp,r.pc,am(a.v),am(b.v),am(a.period),am(b.period)]); });
  const row=(l,p)=>aoa.push(["",bi(l),"","","","","","","",r2(p.IQD),r2(p.USD)]), line=(l,f,sg)=>row(l,pMul(pk(K,f),sg||1));
  aoa.push([],["","","","","","","","","",curOf("IQD"),curOf("USD")]); if(k.sums){ line("Value of work done to date","work"); line("Materials on site","mos"); if(k.less) line(CERT_LESS,"less",-1); line("Gross value to date","gross"); line("Less retention","retention",-1); line("Less advance payment recovered","advRec",-1); line("Less delay penalties","penalties",-1); } line("Net value to date","netToDate"); line("Less previously certified","prevNet",-1); line("Amount due before tax","due"); if(pZero(taxBack(K))||!pZero(taxCut(K))) row("Less tax",pMul(taxCut(K),-1)); if(!pZero(taxBack(K))) row("Tax given back",taxBack(K)); line("Amount payable this certificate","payable");
  const pay=certSt().by[id]; if(pay){ const say=(s,...a)=>[s,trTo(s,L2,true)].map(x=>x.replace(/\{(\d)\}/g,(m,i)=>a[i])).join(" / "); aoa.push([],["",payWord(pay,say)+(pay.st==="paid"&&pay.at?" · "+fmtDate(pay.at):"")],...payLines(pay,say).map(x=>["",x])); }
  if(!k.lines) aoa.push([],[bi(CERT_OLD)]);
  aoa.push([],["Prepared with B.A.B.Y Engineering. Confidential — not for redistribution."]);
  const wb=XLSX.utils.book_new(); const ws=XLSX.utils.aoa_to_sheet(aoa); ws["!cols"]=[{wch:22},{wch:56},{wch:7},{wch:16},{wch:12},{wch:11},{wch:11},{wch:16},{wch:12},{wch:16},{wch:12}]; XLSX.utils.book_append_sheet(wb,ws,"IPC "+c.no);
  try{ await downloadsCap.save({filename:"B.A.B.Y Engineering - "+P.name.replace(/[\\/:*?"<>|]/g,"_")+" - IPC "+c.no+".xlsx",data:new Blob([XLSX.write(latinBook(wb),{bookType:"xlsx",type:"array"})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}); toast("Excel file ready"); }catch(e){ toast("Download was cancelled"); }
}

//@}
//@{full
/* ============================================================
   7. SCHEDULE, WORK STATUS, CASH FLOW
   ============================================================ */
//@}
const DAY=864e5;
//@{full
const iso=d=>new Date(d).toISOString().slice(0,10);
function schedTrades(){
  const trades=aggregateByTrade(boqRows(items)); const f=tenderOf(trades.reduce((a,t)=>a+t.amt,0)).factor;
  const start=Date.parse(P.startDate||iso(Date.now())); const sch=P.sched||{}, copies={}; items.forEach(li=>{ const c=li.category||"Other"; copies[c]=(copies[c]||0)+liMult(li); });
  // last issued/draft certificate gives a progress suggestion per trade
  let lastPct=null, conT=null; if(certs.length){ const c=certs[certs.length-1]; const k=certCalc(c); lastPct={}; const tot={}; k.rows.filter(r=>!r.vo).forEach(r=>{ tot[r.trade]=(tot[r.trade]||0)+r.amt; lastPct[r.trade]=(lastPct[r.trade]||0)+r.v; }); Object.keys(tot).forEach(t=>lastPct[t]=tot[t]>0?lastPct[t]/tot[t]*100:0); if(conOn()&&k.rows.length) conT=tot; }
  let cursor=start;
  const out=trades.map(t=>{ const x=sch[t.trade]||{}; const weeks=Math.max(1,num(x.weeks,2)); const s0=x.start?Date.parse(x.start):cursor; const end=s0+weeks*7*DAY; cursor=s0+Math.ceil(weeks/2)*7*DAY;
    const pct = x.pct!=null&&x.pct!=="" ? Math.min(100,Math.max(0,num(x.pct))) : (lastPct&&lastPct[t.trade]!=null?lastPct[t.trade]:0);
    const now=Date.now(); const planned = now<=s0?0: now>=end?100: (now-s0)/(end-s0)*100;
    const status = pct>=100?"done": pct>0||now>=s0 ? (isLate(pct,planned)?"late":"progress") : "notstarted";
    return {trade:t.trade,amt:t.amt*f,n:copies[t.trade]||0,start:s0,end,weeks,pct,planned,status,fromCert:x.pct==null&&lastPct!=null,w:conT?(conT[t.trade]!=null?conT[t.trade]:pct>0?t.amt*f:0):null}; });
  // a trade that is only in the contract (its work was swapped in the bill) stays while it has certified work; it has nothing left to plan
  if(conT) Object.keys(conT).filter(t=>lastPct[t]>0&&!trades.some(x=>x.trade===t)).forEach(t=>{ const x=sch[t]||{}, weeks=Math.max(1,num(x.weeks,2)), s0=x.start?Date.parse(x.start):start, pct=lastPct[t];
    out.push({trade:t,amt:0,start:s0,end:s0+weeks*7*DAY,weeks,pct,planned:pct,status:pct>=100?"done":"progress",fromCert:true,w:conT[t],only:true}); });
  return out;
}
// progress weighted by value; while nothing is priced yet every copy of an item counts the same, as in progShare. What is done is measured against the contract (w) once it is stored
function workStatus(st){ const tot=st.reduce((a,x)=>a+x.amt,0); const w=x=>tot>0?x.amt:x.n||1; const W=st.reduce((a,x)=>a+w(x),0)||1; const d=x=>x.w==null?w(x):x.w, D=st.reduce((a,x)=>a+d(x),0);
  return {done:D>0?st.reduce((a,x)=>a+d(x)*x.pct,0)/D:0, plan:st.reduce((a,x)=>a+w(x)*x.planned,0)/W}; }
async function setSched(trade,key,val){ P.sched=P.sched||{}; P.sched[trade]=Object.assign({},P.sched[trade]||{},{[key]:val}); await touch({sched:P.sched}); if(key==="pct") logAct("Updated work status",trade+" → "+val+"%"); render(); }
function renderSchedule(){
  if(!P.__sloaded){ P.__sloaded=true; Promise.all([loadSite(),loadVariations()]).then(()=>render()); }
  const st=schedTrades(); if(!st.length) return "<div class='empty-card'><h3>Nothing to schedule yet</h3><p>Add materials first. Each trade in the bill becomes a line in the programme.</p></div>";
  const tot=st.reduce((a,x)=>a+x.amt,0); const ws=workStatus(st); const done=ws.done, plan=ws.plan;
  const n=st.filter(x=>x.status==="late").length, ST=schedState(done,plan,n);
  let s="<div class='toolbar'><div class='grow'><h2 class='sec-h'>Schedule & work status</h2><p class='hint'>Set when each trade starts and how long it takes, and record how much is done. Progress is weighted by value.</p></div><label class='fld w-sm'><span>Project start</span><input type='date' value='"+h(P.startDate||iso(Date.now()))+"' data-chg='projStart'"+(canWrite?"":" disabled")+"></label></div>";
  s+="<div class='status-hero'><div class='ring' style='--p:"+done.toFixed(1)+"'><b class='num'>"+fmt(done,0)+"%</b><span>"+h(T("done"))+"</span></div><div class='sh-txt'><b>"+h(T("Project work status"))+"</b><p>"+h(T("Planned by today"))+": <span class='num'>"+fmt(plan,0)+"%</span> · <span class='chip "+ST.cls+"'>"+h(T(ST.t).replace("{0}",n))+"</span></p>"+
    "<p class='muted small'>"+h(T("Finish"))+": "+h(fmtDate(Math.max(...st.map(x=>x.end))))+"</p></div></div>";
  // gantt
  const t0=Math.min(...st.map(x=>x.start)), t1=Math.max(...st.map(x=>x.end)); const span=Math.max(DAY,t1-t0); const pos=t=>((t-t0)/span*100);
  const months=[]; { const d=new Date(t0); d.setDate(1); while(d.getTime()<=t1){ months.push(d.getTime()); d.setMonth(d.getMonth()+1); } }
  s+="<div class='card'><div class='gantt'><div class='g-head'><div class='g-l'></div>"+gMonths(months,pos)+"</div>";
  const now=Date.now();
  st.forEach(x=>{ const stc={done:"ok",progress:"",late:"bad",notstarted:"muted"}[x.status];
    s+="<div class='g-row'><div class='g-l'><b>"+h(x.trade)+" <span class='chip "+stc+"'>"+h(T({done:"Done",progress:"In progress",late:"Late",notstarted:"Not started"}[x.status]))+"</span></b><div class='g-ctl'>"+
      "<input type='date' value='"+h(iso(x.start))+"' data-chg='sched' data-k='start' data-t='"+h(x.trade)+"' aria-label='Start'"+(canWrite?"":" disabled")+">"+
      "<span class='g-u'><input type='number' min='1' step='1' value='"+h(x.weeks)+"' data-chg='sched' data-k='weeks' data-t='"+h(x.trade)+"' aria-label='Weeks'"+(canWrite?"":" disabled")+"><span class='muted small'>"+h(T("wk"))+"</span></span>"+
      "<span class='g-u'><input type='number' min='0' max='100' step='5' value='"+h(Math.round(x.pct))+"' data-chg='sched' data-k='pct' data-t='"+h(x.trade)+"' aria-label='%'"+(canWrite?"":" disabled")+"><span class='muted small'>%</span></span>"+
      (x.fromCert?"<span class='muted small' title='From the latest payment certificate'>IPC</span>":"")+
      "</div></div><div class='g-r'><div class='g-bar' style='inset-inline-start:"+pos(x.start).toFixed(2)+"%;width:"+Math.max(0.8,(x.end-x.start)/span*100).toFixed(2)+"%' data-tip='"+h(x.trade+" · "+datePair(fmtDate(x.start),fmtDate(x.end))+" · "+fmt(x.pct,0)+"% · "+money(x.amt))+"'><i style='width:"+x.pct.toFixed(1)+"%'></i></div>"+(now>=t0&&now<=t1?"<div class='g-today' style='inset-inline-start:"+pos(now).toFixed(2)+"%'></div>":"")+"</div></div>"; });
  s+="</div></div>";
  // cash flow
  const mm=new Map(); st.forEach(x=>{ const days=Math.max(1,Math.round((x.end-x.start)/DAY)); const perDay=x.amt/days; for(let d=0;d<days;d++){ const dt=new Date(x.start+d*DAY); const k=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0"); mm.set(k,(mm.get(k)||0)+perDay); } });
  const keys=[...mm.keys()].sort(); let cum=0; const planned=keys.map(k=>{ cum+=mm.get(k); return {k,m:mm.get(k),c:cum}; });
  const issued=certs.filter(c=>c.status==="issued"&&c.date).map(c=>({k:c.date.slice(0,7),c:num(c.toDate)})).sort((a,b)=>a.k.localeCompare(b.k));
  s+="<div class='card'><div class='card-h'><h3>Cash flow</h3><span class='muted small'>"+h(T("Spread of the tender price over each trade's duration."))+" "+h(T("To draw one chart, dollars are added at today's rate"))+" (1 "+curOf("USD")+" = "+fxFmt(fxRate())+" "+curOf("IQD")+").</span></div><div class='charts2'>"+barChart(planned.map(p=>({label:monthAx(p.k),v:p.m,tip:monthLbl(p.k)+" · "+money(p.m)})),T("Monthly spend (planned)"))+sCurve(planned,issued,tot)+"</div></div>";
  return s;
}
//@}
// under a chart there is room for "12/26" only where the month names are long words
function monthAx(k){ const [y,m]=k.split("-"); return LANG==="ar"?+m+"/"+y.slice(2):monthLbl(k); }
function monthLbl(k){ const [y,m]=k.split("-"); return dFmt(new Date(+y,+m-1,1),{month:"short",year:"2-digit"}); }
function niceMax(v){ if(v<=0) return 1; const p=Math.pow(10,Math.floor(Math.log10(v))); const n=v/p; return (n<=1?1:n<=2?2:n<=5?5:10)*p; }
function shortN(v){ const a=Math.abs(v); return a>=1e9?fmt(v/1e9,1)+"B":a>=1e6?fmt(v/1e6,1)+"M":a>=1e3?fmt(v/1e3,0)+"k":fmt(v,0); }
function barChart(data,title,opts){
  opts=opts||{}; const W=560,H=220,pl=46,pr=10,pt=26,pb=34; if(!data.length) return "";
  const max=niceMax(Math.max(...data.map(d=>d.v))); const bw=(W-pl-pr)/data.length; const y=v=>pt+(H-pt-pb)*(1-v/max);
  let g=""; for(let i=0;i<=4;i++){ const v=max*i/4; g+="<line x1='"+pl+"' x2='"+(W-pr)+"' y1='"+y(v)+"' y2='"+y(v)+"' class='grid'/><text x='"+(pl-6)+"' y='"+(y(v)+4)+"' class='ax' text-anchor='end'>"+h(shortN(v))+"</text>"; }
  const step=Math.ceil(data.length/10);
  const bars=data.map((d,i)=>{ const x=pl+i*bw+Math.min(4,bw*0.15), w=Math.max(2,bw-2*Math.min(4,bw*0.15)), yy=y(d.v), hh=H-pb-yy; const r=Math.min(4,w/2,hh);
      return "<g><rect class='hit' x='"+(pl+i*bw)+"' y='"+pt+"' width='"+bw+"' height='"+(H-pt-pb)+"' data-tip='"+h(d.tip)+"'/><path class='bar' d='M"+x+","+(H-pb)+" V"+(yy+r)+" Q"+x+","+yy+" "+(x+r)+","+yy+" H"+(x+w-r)+" Q"+(x+w)+","+yy+" "+(x+w)+","+(yy+r)+" V"+(H-pb)+" Z' pointer-events='none'/>"+(i%step===0?"<text x='"+(x+w/2)+"' y='"+(H-pb+16)+"' class='ax' text-anchor='middle'>"+h(d.label)+"</text>":"")+"</g>"; }).join("");
  return "<figure class='chart'><figcaption>"+h(title)+"</figcaption><svg viewBox='0 0 "+W+" "+H+"' role='img' aria-label='"+h(title)+"'>"+g+bars+"<line x1='"+pl+"' x2='"+(W-pr)+"' y1='"+(H-pb)+"' y2='"+(H-pb)+"' class='base'/></svg></figure>";
}
function hBarChart(data,title){
  if(!data.length) return ""; const W=560,rowH=24,pl=200,pr=70,H=data.length*rowH+20; const max=niceMax(Math.max(...data.map(d=>d.v)));
  const rows=data.map((d,i)=>{ const y=10+i*rowH, w=(W-pl-pr)*d.v/max; return "<g><rect class='hit' x='0' y='"+y+"' width='"+W+"' height='"+rowH+"' data-tip='"+h(d.tip)+"'/><text x='"+(pl-8)+"' y='"+(y+16)+"' class='ax lbl' text-anchor='end'>"+h(d.label.length>30?d.label.slice(0,29)+"…":d.label)+"</text><rect class='bar' x='"+pl+"' y='"+(y+5)+"' width='"+Math.max(2,w)+"' height='"+(rowH-10)+"' rx='3' pointer-events='none'/><text x='"+(pl+w+6)+"' y='"+(y+16)+"' class='ax'>"+h(d.vl||shortN(d.v))+"</text></g>"; }).join("");
  return "<figure class='chart'><figcaption>"+h(title)+"</figcaption><svg viewBox='0 0 "+W+" "+H+"' role='img' aria-label='"+h(title)+"'>"+rows+"</svg></figure>";
}
//@{full
function sCurve(planned,issued,tot){
  if(!planned.length) return ""; const W=560,H=220,pl=46,pr=90,pt=26,pb=34; const keys=planned.map(p=>p.k); const allK=[...new Set(keys.concat(issued.map(i=>i.k)))].sort();
  const max=niceMax(Math.max(tot,...issued.map(i=>i.c))); const x=k=>pl+(W-pl-pr)*(allK.length<=1?0.5:allK.indexOf(k)/(allK.length-1)); const y=v=>pt+(H-pt-pb)*(1-v/max);
  let g=""; for(let i=0;i<=4;i++){ const v=max*i/4; g+="<line x1='"+pl+"' x2='"+(W-pr)+"' y1='"+y(v)+"' y2='"+y(v)+"' class='grid'/><text x='"+(pl-6)+"' y='"+(y(v)+4)+"' class='ax' text-anchor='end'>"+h(shortN(v))+"</text>"; }
  const step=Math.ceil(allK.length/8); allK.forEach((k,i)=>{ if(i%step===0) g+="<text x='"+x(k)+"' y='"+(H-pb+16)+"' class='ax' text-anchor='middle'>"+h(monthAx(k))+"</text>"; });
  const path=(pts,cls)=>"<polyline class='"+cls+"' points='"+pts.map(p=>x(p.k)+","+y(p.c)).join(" ")+"'/>";
  let s=path(planned,"l1")+planned.map(p=>"<circle class='hit' cx='"+x(p.k)+"' cy='"+y(p.c)+"' r='10' data-tip='"+h(T("Planned")+" · "+monthLbl(p.k)+" · "+money(p.c))+"'/>").join("");
  const lp=planned[planned.length-1]; s+="<text x='"+(x(lp.k)+6)+"' y='"+(y(lp.c)+4)+"' class='ax dl'>"+h(T("Planned"))+"</text>";
  if(issued.length){ s+=path(issued,"l2")+issued.map(p=>"<circle class='pt2' cx='"+x(p.k)+"' cy='"+y(p.c)+"' r='4'/><circle class='hit' cx='"+x(p.k)+"' cy='"+y(p.c)+"' r='10' data-tip='"+h(T("Certified")+" · "+monthLbl(p.k)+" · "+money(p.c))+"'/>").join(""); const li=issued[issued.length-1]; s+="<text x='"+(x(li.k)+8)+"' y='"+Math.min(y(li.c)+14,H-pb-5)+"' class='ax dl'>"+h(T("Certified"))+"</text>"; }
  return "<figure class='chart'><figcaption>"+h(T("Cumulative: planned against certified"))+"</figcaption><div class='legend'><i class='lg-c1'></i>"+h(T("Planned"))+" <i class='lg-c2'></i>"+h(T("Certified"))+"</div><svg viewBox='0 0 "+W+" "+H+"' role='img' aria-label='S-curve'>"+g+s+"<line x1='"+pl+"' x2='"+(W-pr)+"' y1='"+(H-pb)+"' y2='"+(H-pb)+"' class='base'/></svg></figure>";
}

/* ============================================================
   8. SITE DIARY & PHOTOS
   ============================================================ */
let diary=[];
async function loadDiary(){ const on=here(); let L=[]; try{ L=(await getAll("diary")).sort((a,b)=>(b.date||"").localeCompare(a.date||"")||(b.createdAt-a.createdAt)); }catch(e){} if(on()) diary=L; }
//@}
async function compressImage(file){
  const url=URL.createObjectURL(file); const img=await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=url; });
  const sc=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)); const c=document.createElement("canvas"); c.width=Math.round(img.naturalWidth*sc); c.height=Math.round(img.naturalHeight*sc);
  c.getContext("2d").drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url);
  return await new Promise(r=>c.toBlob(r,"image/jpeg",0.82));
}
async function uploadPhotos(files){
  if(!assetsCap) { toast(T("Photo upload isn't available for your access level.")); return []; }
  const out=[]; for(const f of files){ try{ const b=await compressImage(f); const a=await assetsCap.upload(b); out.push({id:a.id,url:a.url}); }catch(e){ console.error(e); toast(T("A photo couldn't be uploaded.")); } } return out;
}
//@{full
function diaryModal(entry, presetFiles){
  const e=entry||{date:iso(Date.now()),weather:"",workers:"",work:"",issues:"",photos:[]};
  const m=modalShell(entry?"Edit daily report":"New daily report",
    "<div class='row-fields'><label class='fld w-sm'><span>Date</span><input type='date' id='dDate' value='"+h(e.date)+"'></label><label class='fld w-sm'><span>Weather</span><select id='dW'>"+["","Sunny","Hot","Cloudy","Rain","Dust storm","Cold"].map(w=>"<option value='"+w+"'"+(w===e.weather?" selected":"")+">"+h(w?T(w):"—")+"</option>").join("")+"</select></label><label class='fld w-sm'><span>Workers on site</span><input type='number' id='dN' min='0' value='"+h(e.workers)+"'></label></div>"+
    "<label class='fld'><span>Work done today</span><textarea id='dWork' rows='3'>"+h(e.work)+"</textarea></label><label class='fld'><span>Issues, delays, instructions</span><textarea id='dIss' rows='2'>"+h(e.issues)+"</textarea></label>"+
    "<label class='btn ghost'>"+h(T("Add photos"))+"<input type='file' id='dPh' accept='image/*' capture='environment' multiple hidden></label><div class='ph-grid' id='dPrev'></div>",{ok:"Save report",wide:true});
  const $=q=>m.box.querySelector(q); let photos=(e.photos||[]).slice(); let pending=presetFiles?[...presetFiles]:[];
  const prev=()=>{ $("#dPrev").innerHTML=photos.map((p,i)=>"<div class='ph'><img src='"+h(p.url)+"' alt=''><button type='button' data-rmph='"+i+"' aria-label='Remove'>×</button></div>").join("")+pending.map(f=>"<div class='ph pend'><span>"+h(f.name.slice(0,14))+"</span></div>").join("");
    $("#dPrev").querySelectorAll("[data-rmph]").forEach(b=>b.onclick=()=>{ photos.splice(+b.dataset.rmph,1); prev(); }); };
  $("#dPh").addEventListener("change",ev=>{ pending=pending.concat([...ev.target.files]); prev(); });
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); prev();
  m.box.querySelector("[data-ok]").onclick=()=>{ const data={date:$("#dDate").value,weather:$("#dW").value,workers:num($("#dN").value),work:$("#dWork").value.trim(),issues:$("#dIss").value.trim()}; m.close();
    guard(async()=>{ if(pending.length){ toast(T("Uploading photos…")); photos=photos.concat(await uploadPhotos(pending)); } data.photos=photos;
      if(entry){ await pdoc("diary",entry.id).update(data); Object.assign(entry,data); }
      else { data.by=profile?profile.username:""; data.createdAt=Date.now(); const r=await pcol("diary").add(data); diary.unshift(Object.assign({id:r.id},data)); logAct("Daily report",data.date+(photos.length?" · "+photos.length+" "+T("photos"):"")); }
      render(); toast("Report saved"); }); };
}
//@}
function viewPhoto(url){ const m=modalShell("Photo","<img class='ph-big' src='"+h(url)+"' alt=''>",{ok:"Close",cancel:false,wide:true}); m.box.querySelector("[data-ok]").onclick=m.close; m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); }
//@{full
function renderDiary(){
  if(!P.__dloaded){ P.__dloaded=true; loadDiary().then(()=>render()); }
  let s="<div class='toolbar'><div class='grow'><h2 class='sec-h'>Site diary</h2><p class='hint'>Daily reports with photos: evidence for payments, delays and disputes.</p></div>"+(canWrite?"<button class='btn' data-act='newDiary'>+ Daily report</button>":"")+"</div>";
  if(!diary.length) return s+"<div class='empty-card'><h3>No reports yet</h3><p>Write today's report: weather, workers, work done, problems and photos.</p></div>";
  s+="<div class='diary'>"+diary.map(d=>"<article class='card d-entry'><div class='card-h'><h3 class='num'>"+h(dayTx(d.date))+"</h3><div class='btn-row'><span class='muted small'>"+(d.weather?h(T(d.weather))+" · ":"")+(d.workers?d.workers+" "+h(T("workers"))+" · ":"")+"@"+h(d.by||"")+"</span>"+(canWrite?"<button class='icon-btn' data-act='editDiary' data-id='"+h(d.id)+"' aria-label='Edit'>✎</button><button class='icon-btn danger' data-act='delDiary' data-id='"+h(d.id)+"' aria-label='Delete'>×</button>":"")+"</div></div>"+
    (d.work?"<p class='notr d-txt'>"+h(d.work)+"</p>":"")+(d.issues?"<p class='notr d-iss'>⚠ "+h(d.issues)+"</p>":"")+
    ((d.photos||[]).length?"<div class='ph-grid'>"+d.photos.map(p=>"<button class='ph' data-act='photo' data-url='"+h(p.url)+"'><img src='"+h(p.url)+"' alt='' loading='lazy'></button>").join("")+"</div>":"")+"</article>").join("")+"</div>";
  return s;
}

/* ============================================================
   9. DELIVERIES AGAINST THE PURCHASE LIST
   ============================================================ */
let deliveries=[];
async function loadDeliveries(){ const on=here(); let L=[]; try{ L=(await getAll("deliveries")).sort((a,b)=>(b.date||"").localeCompare(a.date||"")); }catch(e){} if(on()) deliveries=L; }
async function addDelivery(){
  const list=()=>purchaseList(items).filter(e=>concOpen(e.mat)==null).map(e=>({value:e.mat+"|"+e.unit,label:T(e.mat)+" ("+T(e.unit)+")"})), pl=list(); if(!pl.length&&!concNote()) return toast("Add materials first");
  const f=await openModal({title:"Record a delivery", ok:"Save", fields:[
    {name:"mat",label:"Material",type:"select",value:pl[0]?pl[0].value:"",options:pl},
    {name:"qty",label:"Quantity delivered",type:"number",step:"0.01"},{name:"date",label:"Date",type:"date",value:iso(Date.now())},
    {name:"supplier",label:"Supplier (optional)"},{name:"note",label:"Delivery note / invoice no. (optional)"}],after:b=>concInForm(b,b.querySelector("select"),()=>optHtml(list()))});
  if(!f||!num(f.qty)||!f.mat) return;
  const [mat,unit]=f.mat.split("|"); const d={mat,unit,qty:num(f.qty),date:f.date,supplier:f.supplier,note:f.note,by:profile?profile.username:"",createdAt:Date.now()};
  const r=await pcol("deliveries").add(d); deliveries.unshift(Object.assign({id:r.id},d)); logAct("Delivery received",fmt(d.qty,2)+" "+unit+" "+trTo(mat,"en")); render(); toast("Saved");
}
//@}
function renderPurchase(){
//@{full
  if(!sharedMode && !P.__delloaded){ P.__delloaded=true; loadDeliveries().then(()=>render()); }
//@}
//@{full
  const pl=purchaseList(scopedItems()); const rec={}; deliveries.forEach(d=>{ const k=d.mat+"|"+d.unit; rec[k]=(rec[k]||0)+num(d.qty); });
//@}
//@{boq
  const pl=purchaseList(scopedItems());
//@}
//@{full
  let s="<div class='toolbar'><label class='fld'><span>Scope</span><select data-chg='boqScope'>"+scopeOptions(boqScope)+"</select></label><div class='grow'></div>"+(canWrite&&pl.length?"<button class='btn ghost' data-act='addDelivery'>+ Record a delivery</button>":"")+(rfqOk()&&pl.length?"<button class='btn ghost' data-act='rfq'>Request quotation"+(rfqSel.size?" ("+rfqSel.size+")":"")+"</button>":"")+exportBtn()+"</div>";
//@}
//@{boq
  let s="<div class='toolbar'><label class='fld'><span>Scope</span><select data-chg='boqScope'>"+scopeOptions(boqScope)+"</select></label><div class='grow'></div>"+(rfqOk()&&pl.length?"<button class='btn ghost' data-act='rfq'>Request quotation"+(rfqSel.size?" ("+rfqSel.size+")":"")+"</button>":"")+exportBtn()+"</div>";
//@}
  s+="<p class='hint'>What to order: bags of cement, tiles, boards, litres of paint and so on, worked out from the total quantity including each item's wastage, using the consumption rates in the Rate library. Counts are rounded up.</p>"+concCard();
  if(!pl.length) return s+"<div class='empty-card'><h3>No materials to order yet</h3><p>Items such as tiles, plaster, paint, blockwork, gypsum ceilings and concrete produce an order list automatically.</p></div>";
//@{full
  const any=deliveries.length>0;
//@}
//@{full
  s+="<div class='card'><div class='tbl-wrap'><table><thead><tr>"+(rfqOk()?"<th></th>":"")+"<th>Material</th><th class='r'>Quantity</th><th>Unit</th>"+(any?"<th class='r'>Received</th><th class='r'>Still needed</th><th>Delivery</th>":"")+"<th>Used for</th></tr></thead><tbody>";
//@}
//@{boq
  s+="<div class='card'><div class='tbl-wrap'><table><thead><tr>"+(rfqOk()?"<th></th>":"")+"<th>Material</th><th class='r'>Quantity</th><th>Unit</th>"+"<th>Used for</th></tr></thead><tbody>";
//@}
//@{full
  pl.forEach(e=>{ const k=e.mat+"|"+e.unit; const need=UNIT_INT[e.unit]?Math.ceil(e.qty-1e-9):e.qty; const got=rec[k]||0; const pct=need>0?got/need*100:0;
//@}
//@{boq
  pl.forEach(e=>{ const k=e.mat+"|"+e.unit;
//@}
    s+="<tr>"+(rfqOk()?concOpen(e.mat)!=null?"<td></td>":"<td><input type='checkbox' data-chg='rfqPick' data-k='"+h(k)+"'"+(rfqSel.has(k)?" checked":"")+" aria-label='Select'></td>":"")+"<td><b>"+h(T(e.mat))+"</b></td><td class='r num strong'>"+qtyOut(e.qty,e.unit)+"</td><td>"+h(e.unit)+"</td>"+
//@{full
      (any&&concOpen(e.mat)!=null?"<td colspan='3'>"+concAsk()+"</td>":any?"<td class='r num'>"+(got?qtyOut(got,e.unit):"—")+"</td><td class='r num "+(need-got<=0?"down":"")+"'>"+(need-got>0?qtyOut(need-got,e.unit):"✓")+"</td><td><span class='mini-bar "+(pct>=100?"":pct>0?"near":"")+"'><i style='width:"+Math.min(100,pct).toFixed(0)+"%'></i></span></td>":"")+
//@}
      "<td class='muted small'>"+h([...e.uses].slice(0,3).map(x=>T(x)).join(", "))+(e.uses.size>3?" +"+(e.uses.size-3):"")+"</td></tr>"; });
  s+="</tbody></table></div></div>";
//@{full
  if(any){ s+="<div class='card'><div class='card-h'><h3>Deliveries</h3></div><div class='tbl-wrap'><table><thead><tr><th>Date</th><th>Material</th><th class='r'>Quantity</th><th>Supplier</th><th>Note</th><th>By</th><th></th></tr></thead><tbody>"+
    deliveries.map(d=>"<tr><td class='num small'>"+h(dayTx(d.date))+"</td><td>"+h(T(d.mat))+"</td><td class='r num'>"+qtyOut(d.qty,d.unit)+" "+h(T(d.unit))+"</td><td>"+h(d.supplier||"")+"</td><td class='small'>"+h(d.note||"")+"</td><td class='small'>@"+h(d.by||"")+"</td><td class='acts'>"+(canWrite?"<button class='icon-btn danger' data-act='delDelivery' data-id='"+h(d.id)+"' aria-label='Delete'>×</button>":"")+"</td></tr>").join("")+"</tbody></table></div></div>"; }
//@}
  return s;
}

/* ============================================================
   11. ACCOUNT CONTROL  13. STATISTICS  (admin)
   ============================================================ */
let admMap={}, adminLog=[], matStats=null, allProjects=[];
async function openAdmin(){
  if(!isOwnerUser) return;
  view="admin"; viewUid=null; adminSel=null;
  document.getElementById("main").innerHTML="<div class='loading'><div class='spinner'></div> "+h(T("Loading accounts…"))+"</div>";
  const s=await db.collection("u").get();
  adminUsers=s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(u=>u.username).sort((a,b)=>(b.lastSeenAt||0)-(a.lastSeenAt||0));
  allProjects=[]; adminLog=[];
  await Promise.all(adminUsers.map(async u=>{
    try{ const q=await db.collection("u/"+u.id+"/p").get(); const all=q.docs.map(d=>Object.assign({id:d.id,owner:u.id},d.data())); const ps=all.filter(p=>p.kind==="project"); /* team projects live once in the shared team space: count each for the person who owns the team */ await Promise.all(all.filter(p=>p.kind==="teamref").map(async p=>{ try{ const m=await db.doc(rootOf(p)).get(); if(m.exists){ const d=m.data(); if(d.teamOwner===u.id) ps.push(Object.assign({},p,d,{id:p.id,kind:"teamref",key:p.key,owner:u.id})); } }catch(e){} })); u.pc=ps.length; u.value=ps.reduce((a,p)=>a+approxIQD(p.grandTotal,p),0); allProjects=allProjects.concat(ps); }catch(e){ u.pc=0; u.value=0; }
    try{ const l=await db.collection("u/"+u.id+"/log").get(); adminLog=adminLog.concat(l.docs.map(d=>d.data()).sort((a,b)=>b.at-a.at).slice(0,25)); }catch(e){}
  }));
  admMap={}; try{ const a=await db.collection("adm").get(); a.docs.forEach(d=>admMap[d.id]=d.data()); }catch(e){}
  adminLog.sort((a,b)=>b.at-a.at);
  render();
}
function weekBuckets(ts,n){ const now=Date.now(); const out=[]; for(let i=n-1;i>=0;i--){ const end=now-i*7*DAY, start=end-7*DAY; out.push({label:dFmt(start,{month:"short",day:"numeric"}),v:ts.filter(t=>t>start&&t<=end).length}); } return out; }
function renderAdmin(){
  const now=Date.now(); const active=adminUsers.filter(u=>now-(u.lastSeenAt||0)<7*864e5).length;
  let s="<section class='intro'><h1>Admin</h1><p>Every B.A.B.Y Engineering account and project. You can open any project read-only.</p></section>";
  s+="<div class='sum-strip'><div><span>Accounts</span><b class='num'>"+adminUsers.length+"</b></div><div><span>Active this week</span><b class='num'>"+active+"</b></div><div><span>Projects</span><b class='num'>"+allProjects.length+"</b></div><div><span>Value estimated</span><b class='num'>"+h(moneyIn("IQD",adminUsers.reduce((a,u)=>a+(u.value||0),0)))+"</b></div></div>";
  if(adminSel){
    const u=adminUsers.find(x=>x.id===adminSel); const a=admMap[u.id]||{};
    s+="<div class='card'><div class='card-h'><h3>@"+h(u.username)+" — "+h(u.name)+(a.suspended?" <span class='chip bad'>Suspended</span>":"")+"</h3><div class='btn-row'>"+(u.id!==uid?"<button class='btn small "+(a.suspended?"":"danger-ghost")+"' data-act='admSuspend' data-id='"+h(u.id)+"'>"+(a.suspended?"Reactivate account":"Suspend account")+"</button>":"")+"<button class='btn small ghost' data-act='adminBack'>All accounts</button></div></div>"+
      "<p class='muted small'>"+T("Age")+" "+h(u.age)+" · "+T("joined")+" "+h(fmtDate(u.createdAt))+" · "+T("last seen")+" "+h(fmtDate(u.lastSeenAt))+"</p>"+
      "<label class='fld'><span>Admin notes (only you see these)</span><textarea id='admNote' rows='2' data-chg='admNote' data-id='"+h(u.id)+"'>"+h(a.note||"")+"</textarea></label>";
    if(!adminProjects.length) s+="<p class='hint'>No projects yet.</p>";
    else{ s+="<div class='tbl-wrap'><table><thead><tr><th>Project</th><th>Type</th><th class='r'>Area</th><th class='r'>Tender price</th><th>Updated</th></tr></thead><tbody>";
      adminProjects.forEach(p=>{ s+="<tr class='click' data-act='adminOpen' data-id='"+h(p.id)+"'><td><b>"+h(p.name||"—")+"</b>"+(p.shareKey?" <span class='chip ok'>Shared</span>":"")+(p.kind==="teamref"?" <span class='chip'>Team</span>":"")+"</td><td>"+h(SCOPES[p.scope]||"—")+"</td><td class='r num'>"+fmt(p.totalArea,1)+" m²</td><td class='r num'>"+h(moneyIn(p.currency==="USD"?"USD":"IQD",p.grandTotal||0))+"</td><td class='num small'>"+h(fmtDate(p.updatedAt))+"</td></tr>"; });
      s+="</tbody></table></div>"; }
    const ul=adminLog.filter(l=>l.by===u.username).slice(0,15);
    if(ul.length) s+="<h4 class='sub-h'>Recent activity</h4><ul class='act-list'>"+ul.map(l=>"<li><span class='act-dot'></span><div><b>"+h(T(l.action))+"</b> <span>"+h(daysIn(l.detail))+"</span><div class='muted small'>"+h(l.project)+" · "+h(fmtWhen(l.at))+"</div></div></li>").join("")+"</ul>";
    return s+"</div>";
  }
  // statistics
  s+="<div class='card'><div class='card-h'><h3>Usage statistics</h3></div><div class='charts2'>"+
    barChart(weekBuckets(adminUsers.map(u=>u.createdAt||0),12).map(d=>({label:d.label,v:d.v,tip:d.label+" · "+d.v+" "+T("sign-ups")})),T("New accounts per week"))+
    barChart(weekBuckets(allProjects.map(p=>p.createdAt||0),12).map(d=>({label:d.label,v:d.v,tip:d.label+" · "+d.v+" "+T("projects")})),T("New projects per week"))+
    hBarChart(adminUsers.filter(u=>u.value>0).sort((a,b)=>b.value-a.value).slice(0,10).map(u=>({label:"@"+u.username,v:u.value,vl:shortN(u.value),tip:"@"+u.username+" · "+moneyIn("IQD",u.value)})),T("Value estimated by user (IQD)"))+
    (matStats?hBarChart(matStats.slice(0,15).map(m=>({label:T(m.name),v:m.n,vl:m.n+" "+T("projects"),tip:T(m.name)+" · "+m.n+" "+T("projects")+" · "+moneyIn("IQD",m.val)})),T("Most used materials")):"<div class='stat-cta'><p class='hint'>See which materials your users price most often. This reads every project, so it can take a moment.</p><button class='btn small ghost' data-act='matStats'>Analyse materials used</button></div>")+
    "</div></div>";
  s+="<div class='card'><div class='tbl-wrap'><table><thead><tr><th>User</th><th>Name</th><th class='r'>Age</th><th class='r'>Projects</th><th class='r'>Value (IQD)</th><th>Joined</th><th>Last seen</th></tr></thead><tbody>";
  adminUsers.forEach(u=>{ const a=admMap[u.id]||{}; s+="<tr class='click' data-act='adminUser' data-id='"+h(u.id)+"'><td><b>@"+h(u.username)+"</b>"+(u.id===uid?" <span class='chip'>You</span>":"")+(a.suspended?" <span class='chip bad'>Suspended</span>":"")+(a.note?" <span class='muted small' title='"+h(a.note)+"'>✎</span>":"")+"</td><td>"+h(u.name)+"</td><td class='r num'>"+h(u.age)+"</td><td class='r num'>"+(u.pc||0)+"</td><td class='r num'>"+fmt(u.value,0)+"</td><td class='num small'>"+h(fmtDate(u.createdAt))+"</td><td class='num small'>"+h(fmtDate(u.lastSeenAt))+"</td></tr>"; });
  s+="</tbody></table></div></div>";
  if(adminLog.length) s+="<div class='card'><div class='card-h'><h3>Recent activity</h3></div><ul class='act-list'>"+adminLog.slice(0,25).map(l=>"<li><span class='act-dot'></span><div><b>@"+h(l.by)+"</b> "+h(T(l.action))+" <span>"+h(daysIn(l.detail))+"</span><div class='muted small'>"+h(l.project)+" · "+h(fmtWhen(l.at))+"</div></div></li>").join("")+"</ul></div>";
  return s;
}
async function adminUser(id){
  adminSel=id; viewUid=id;
  const q=await db.collection("u/"+id+"/p").get();
  adminProjects=q.docs.map(d=>Object.assign({id:d.id},d.data())).filter(p=>p.kind==="project"||p.kind==="teamref");
  await Promise.all(adminProjects.filter(p=>p.kind==="teamref").map(async p=>{ try{ const m=await db.doc(rootOf(p)).get(); if(m.exists) Object.assign(p,m.data(),{kind:"teamref",key:p.key}); }catch(e){} }));
  viewUid=null; render();
}
async function admSuspend(id){
  const a=admMap[id]||{}; const u=adminUsers.find(x=>x.id===id); const on=!a.suspended;
  if(!await confirmBox(on?"Suspend account?":"Reactivate account?",on?h(T("@{0} can no longer open B.A.B.Y Engineering. Their projects are kept.").replace("{0}",u.username)):h(T("@{0} can use B.A.B.Y Engineering again.").replace("{0}",u.username)),on?"Suspend":"Reactivate")) return;
  const d=Object.assign({},a,{suspended:on,updatedAt:Date.now()}); await db.doc("adm/"+id).set(d); admMap[id]=d; render(); toast(on?"Account suspended":"Account reactivated");
}
async function matStatsRun(){
  toast(T("Analysing…")); const cnt={};
  for(const p of allProjects){ try{ const q=await db.collection("u/"+p.owner+"/p/"+p.id+"/lineItems").get(); const seen=new Set();
      q.docs.forEach(d=>{ const li=d.data(); const k=li.itemId&&li.itemId!=="custom"?li.itemId:li.item; const c=cnt[k]||(cnt[k]={name:li.item,n:0,val:0}); if(!seen.has(k)){ c.n++; seen.add(k); } c.val+=approxIQD(li.total,p); }); }catch(e){} }
  matStats=Object.values(cnt).sort((a,b)=>b.n-a.n||b.val-a.val); render();
}
async function checkSuspended(){ try{ const a=await db.doc("adm/"+uid).get(); return a.exists&&a.data().suspended; }catch(e){ return false; } }

//@{full
/* ============================================================
   14. PHONE SITE MODE
   ============================================================ */
let smRoom=null;
function renderSiteMode(){
  const st=schedTrades(); const done=workStatus(st).done;
  let s="<div class='sm'><div class='sm-top'><div class='ring big' style='--p:"+done.toFixed(1)+"'><b class='num'>"+fmt(done,0)+"%</b><span>"+h(T("done"))+"</span></div><div><h2>"+h(P.name)+"</h2><p class='muted'>"+h(fmtDate(Date.now()))+"</p></div></div>";
  s+="<label class='sm-photo'><span>📷</span><b>"+h(T("Photo + note for today"))+"</b><input type='file' accept='image/*' capture='environment' multiple hidden data-chg='smPhoto'></label>";
  s+="<h3 class='sm-h'>Work status</h3><div class='sm-trades'>"+(st.length?st.map(x=>"<div class='sm-t'><div class='sm-tn'><b>"+h(x.trade)+"</b><span class='num'>"+fmt(x.pct,0)+"%</span></div><input type='range' min='0' max='100' step='5' value='"+Math.round(x.pct)+"' data-chg='smPct' data-t='"+h(x.trade)+"' aria-label='"+h(x.trade)+"'"+(canWrite?"":" disabled")+"></div>").join(""):"<p class='hint'>Add materials to the project first.</p>")+"</div>";
  s+="<h3 class='sm-h'>Measure a room</h3><div class='sm-rooms'>"+rooms.map(r=>"<button class='sm-r"+(smRoom===r.id?" on":"")+"' data-act='smRoom' data-id='"+h(r.id)+"'>"+h(r.name)+"<span class='num'>"+fmt(r.floorAreaM2,1)+" m²</span></button>").join("")+"</div>";
  const r=smRoom&&R(smRoom);
  if(r){ const g=geo(r); const nd=sumOp(g.doors,()=>1), nw=sumOp(g.wins,()=>1);
    s+="<div class='sm-meas'><div class='sm-in'><label><span>Length (m)</span><input type='number' inputmode='decimal' step='0.01' value='"+h(r.lengthM||"")+"' data-chg='roomDim' data-field='lengthM' data-id='"+h(r.id)+"'></label><label><span>Width (m)</span><input type='number' inputmode='decimal' step='0.01' value='"+h(r.widthM||"")+"' data-chg='roomDim' data-field='widthM' data-id='"+h(r.id)+"'></label><label><span>Height (m)</span><input type='number' inputmode='decimal' step='0.05' value='"+h(g.H)+"' data-chg='roomDim' data-field='wallHeightM' data-id='"+h(r.id)+"'></label></div>"+
      "<div class='sm-step'><span>Doors</span><button data-act='smOp' data-k='door' data-d='-1' aria-label='−'>−</button><b class='num'>"+nd+"</b><button data-act='smOp' data-k='door' data-d='1' aria-label='+'>+</button></div>"+
      "<div class='sm-step'><span>Windows</span><button data-act='smOp' data-k='window' data-d='-1' aria-label='−'>−</button><b class='num'>"+nw+"</b><button data-act='smOp' data-k='window' data-d='1' aria-label='+'>+</button></div>"+
      "<p class='muted small'>"+h(T("Floor"))+" "+fmt(g.A,2)+" m² · "+h(T("Walls (net)"))+" "+fmt(computeBasis("wall_net",{room:r},{}).q,2)+" m²</p></div>"; }
  return s+"<button class='btn ghost sm-exit' data-act='siteModeOff'>Exit site mode</button></div>";
}
async function smOp(kind,delta){
  const r=R(smRoom); const ops=(r.openings||[]).map(o=>Object.assign({},o));
  let o=ops.find(x=>x.kind===kind);
  if(delta>0){ if(o) o.count=(parseInt(o.count,10)||1)+1; else ops.push(kind==="door"?{kind,widthM:0.9,heightM:2.1,count:1}:{kind,widthM:1.2,heightM:1.2,sillM:0.9,count:1}); }
  else if(o){ o.count=(parseInt(o.count,10)||1)-1; if(o.count<=0) ops.splice(ops.indexOf(o),1); }
  await updateRoom(r.id,{openings:ops}); await refreshTotals(); render();
}
//@}

/* buyers may send suppliers a request for quotation (it only builds a message) */
RO_ACTS.add("rfq"); RO_CHG.add("rfqPick");
