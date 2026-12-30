/* ============================================================
   v26 — quality control (inspections, defects) · safety (daily
   checks, incidents) · requests to add items to the bill
   Stored in the site space (w/<key>/x/qc, df, sf, bq) so the phone
   app (no prices) and the office both read and write them.
   ============================================================ */
G("prelims","Health & Safety",[
  ["hs_helmet","Safety helmet","No.","manual",{waste:0},null],["hs_boots","Safety boots","pair","manual",{waste:0},null],["hs_vest","High-visibility vest","No.","manual",{waste:0},null],
  ["hs_gloves","Work gloves","pair","manual",{waste:0},null],["hs_goggles","Safety goggles","No.","manual",{waste:0},null],["hs_ear","Ear protection","No.","manual",{waste:0},null],
  ["hs_mask","Dust masks","No.","manual",{waste:0},null],["hs_harness","Full-body harness with lanyard","No.","manual",{waste:0},null],["hs_net","Safety netting","m2","manual",{waste:5},null],
  ["hs_edge","Edge protection guard rails","mL","manual",{waste:0},null],["hs_signs","Safety signs","set","manual",{waste:0},null],["hs_firstaid","First aid kit","No.","manual",{waste:0},null],
  ["hs_ext","Fire extinguisher (site)","No.","manual",{waste:0},null],["hs_officer","Safety officer","month","manual",{waste:0},null],["hs_training","Safety induction and toolbox talks","LS","manual",{waste:0},null]
]);
//@{full
const QC_TPL={
  "Concrete pour":["Formwork level, line and tight joints","Rebar size, spacing and laps as drawing","Cover blocks in place","Pipes and sleeves in place before pouring","Slump test done","Test cubes taken","Compaction with vibrator","Curing started"],
  "Blockwork":["Wall in line and plumb","Mortar joints full and even","Bond pattern correct","Openings and lintels as drawing","Wall tied to columns"],
  "Plaster":["Surface straight (2 m straightedge)","Thickness within limits","Corners sharp, beads fixed","No cracks or hollow sound","Curing done"],
  "Tiling":["Level and slope to drain","No hollow tiles (tap test)","Joints even and straight","Cuts neat, edges ground","Grout complete and clean"],
  "Painting":["Surface smooth, putty sanded","Primer applied","Even colour, no patches","No drips or brush marks","Edges clean"],
  "Waterproofing":["Surface clean and dry","Primer applied","Upturns at walls","Overlaps sealed","Flood test 24 h passed"],
  "Plumbing":["Pipe route as drawing","Pressure test passed","No leaks at joints","Drains have slope","Pipes clipped"],
  "Electrical":["Conduits fixed and continuous","Box levels and heights correct","Cable sizes as drawing","Earthing connected","Insulation test passed"],
  "Doors and windows":["Frame plumb and level","Fixings secure","Opens and closes smoothly","Hardware complete","Sealant around frame"],
  "Ceiling":["Level and grid straight","Hangers secure","Board joints taped","Access panels in place","No cracks"],
  "Other":[]
};
const SAFETY_CHECK=["Everyone wearing helmet and boots","High-visibility vests worn","Harness used above 2 m","Edges and openings protected","Scaffolding checked and safe","Ladders in good condition","Walkways clear and tidy","Electrical cables safe and off the ground","Fire extinguishers in place","First aid kit available","Excavations protected","Machines run by trained operators"];
const INC_KINDS=["Near miss","Injury","Property damage","Unsafe act","Unsafe condition","Fire"];
const QS0=()=>({qc:[],df:[],sf:[],bq:[]}); let QSm=QS0();
const QS=()=>view==="worker"&&wk?(wk.QS||(wk.QS=QS0())):QSm;
const siteBase=()=>"w/"+(view==="worker"&&wk?wk.key:P&&P.siteKey)+"/x/";
async function loadQS(){ const b=siteBase(), was=view==="worker"&&wk&&wk.QS||{}; if(/undefined|null/.test(b)) return QS0(); const out=QS0(); await Promise.all(["qc","df","sf","bq"].map(async k=>{ try{ const s=await db.collection(b+k).get(); out[k]=s.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,c)=>(c.createdAt||0)-(a.createdAt||0)); }catch(e){ out[k]=siteKept(e,was[k]); } })); return out; }
const who_=()=>view==="worker"&&wk?{by:wk.mem.username,uid}:{by:profile?profile.username:"",uid};
const canQC=()=>view==="worker"&&wk?wkCan("qc"):hasPerm("qc")&&baseCanWrite&&!sharedMode&&!adminViewing;
const canSafety=()=>view==="worker"&&wk?wkCan("safety"):hasPerm("safety")&&baseCanWrite&&!sharedMode&&!adminViewing;
const canFix=()=>view==="worker"&&wk?(wkCan("siteReport")||wkCan("qc")):(hasPerm("planEdit")||hasPerm("qc"))&&baseCanWrite&&!sharedMode&&!adminViewing;
function qLocs(){ return storeLocs(); }
async function qAdd(col,d){ const rec=Object.assign({},d,who_(),{createdAt:Date.now()}); const r=await db.collection(siteBase()+col).add(rec); rec.id=r.id; QS()[col].unshift(rec); return rec; }
async function qUpd(col,item,upd){ await db.doc(siteBase()+col+"/"+item.id).update(upd); Object.assign(item,upd); }
//@}
function photoInput(id){ return assetsCap?"<label class='btn ghost small'>📷 "+h(T("Add photos"))+"<input type='file' id='"+id+"' accept='image/*' capture='environment' multiple hidden></label><span class='muted small' id='"+id+"N'></span>":""; }
function photoGrid(ph){ return (ph||[]).length?"<div class='ph-grid'>"+ph.map(p=>"<button class='ph' data-act='photo' data-url='"+h(p.url)+"'><img src='"+h(p.url)+"' alt='' loading='lazy'></button>").join("")+"</div>":""; }
//@{full

/* ---------------- quality ---------------- */
function qcBody(){
  const S=QS(); const open=S.df.filter(d=>d.status!=="closed"); const late=open.filter(d=>d.fixBy&&d.fixBy<today_()&&d.status==="open");
  const ok=S.qc.filter(x=>x.result==="ok").length;
  let s="<div class='sum-strip'><div><span>"+h(T("Inspections"))+"</span><b class='num'>"+S.qc.length+"</b></div><div><span>"+h(T("Approved"))+"</span><b class='num'>"+ok+"</b></div><div class='"+(open.length?"up":"")+"'><span>"+h(T("Open defects"))+"</span><b class='num'>"+open.length+"</b></div><div class='"+(late.length?"up":"")+"'><span>"+h(T("Late"))+"</span><b class='num'>"+late.length+"</b></div></div>";
  s+="<div class='btn-row st-acts'>"+(canQC()?"<button class='btn' data-act='qcNew'>＋ "+h(T("New inspection"))+"</button><button class='btn ghost' data-act='dfNew'>＋ "+h(T("Defect"))+"</button>":"")+"<button class='btn ghost' data-act='qsRefresh'>↻ "+h(T("Refresh"))+"</button></div>";
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Defects to fix"))+"</h3></div>"+(open.length?open.map(d=>"<div class='rq'><div class='rq-m'><b>"+h(d.text)+"</b><span class='muted small'>"+h([placeOf(d),T(d.trade||""),d.assignee?T("for")+" "+d.assignee:"",d.fixBy?T("fix by")+" "+fmtDate(Date.parse(d.fixBy)):"","@"+d.by].filter(Boolean).join(" · "))+"</span>"+photoGrid(d.photos)+"</div>"+
    "<div class='rq-s'><span class='chip "+(d.status==="fixed"?"ok":d.fixBy&&d.fixBy<today_()?"bad":"warn")+"'>"+h(T(d.status==="fixed"?"Fixed — waiting for QC check":d.fixBy&&d.fixBy<today_()?"Late":"Open"))+"</span></div>"+
    "<div class='rq-a'>"+(d.status==="open"&&canFix()?"<button class='btn small' data-act='dfFixed' data-id='"+h(d.id)+"'>"+h(T("Mark fixed"))+"</button>":"")+(d.status==="fixed"&&canQC()?"<button class='btn small' data-act='dfClose' data-id='"+h(d.id)+"'>"+h(T("Checked — close"))+"</button><button class='btn small ghost' data-act='dfReopen' data-id='"+h(d.id)+"'>"+h(T("Not fixed"))+"</button>":"")+"</div></div>").join(""):"<p class='hint'>"+h(T("No open defects."))+"</p>")+"</div>";
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Inspections"))+"</h3></div>"+(S.qc.length?S.qc.slice(0,30).map(x=>{ const f=(x.items||[]).filter(i=>i.r==="f").length, p=(x.items||[]).filter(i=>i.r==="p").length;
      return "<details class='qc-i'><summary><span class='chip "+(x.result==="ok"?"ok":"bad")+"'>"+h(T(x.result==="ok"?"Approved":"Rework"))+"</span><b>"+h(T(x.trade))+"</b><span class='muted small'>"+h([placeOf(x),dayTx(x.date),"@"+x.by].filter(Boolean).join(" · "))+" · ✓"+p+" ✗"+f+"</span></summary><ul class='qc-l'>"+(x.items||[]).map(i=>"<li class='"+oneOf(i.r,["p","f","n"],"")+"'><b>"+({p:"✓",f:"✗",n:"–"}[i.r]||"·")+"</b> "+h(T(i.t))+(i.note?" <em>— "+h(i.note)+"</em>":"")+"</li>").join("")+"</ul>"+(x.note?"<p class='small'>"+h(x.note)+"</p>":"")+photoGrid(x.photos)+"</details>"; }).join(""):"<p class='hint'>"+h(T("No inspections yet. Inspect each stage before the next one starts: formwork before concrete, plaster before paint, waterproofing before tiles."))+"</p>")+"</div>";
  return s;
}
function qcForm(){
  const locs=qLocs(); let trade=Object.keys(QC_TPL)[0]; let rows=QC_TPL[trade].map(t=>({t,r:"",note:""}));
  const m=modalShell(T("New inspection"),"<div class='row-fields'><label class='fld'><span>"+h(T("Place"))+"</span><select id='qPlace'>"+locs.map(o=>"<option value='"+h(o.value)+"'>"+h(o.label)+"</option>").join("")+"</select></label><label class='fld'><span>"+h(T("Work"))+"</span><select id='qTrade'>"+Object.keys(QC_TPL).map(k=>"<option value='"+h(k)+"'>"+h(T(k))+"</option>").join("")+"</select></label><label class='fld w-sm'><span>"+h(T("Date"))+"</span><input type='date' id='qDate' value='"+today_()+"'></label></div>"+
    "<div id='qRows' class='qc-rows'></div><div class='row-fields'><label class='fld grow'><span>"+h(T("Add a check"))+"</span><input id='qExtra' placeholder='"+h(T("e.g. Slope of balcony floor"))+"'></label><button type='button' class='btn small ghost' id='qAddRow'>+ "+h(T("Add"))+"</button></div>"+
    "<div class='row-fields'><label class='fld w-sm'><span>"+h(T("Fix failed items by"))+"</span><input type='date' id='qFix' value='"+addDays(today_(),3)+"'></label><label class='fld'><span>"+h(T("Who fixes it (optional)"))+"</span><input id='qWho' placeholder='"+h(T("e.g. tiling subcontractor"))+"'></label></div>"+
    "<label class='fld'><span>"+h(T("Notes (optional)"))+"</span><input id='qNote'></label>"+photoInput("qPh"),{ok:T("Save inspection"),wide:true}); const $=q=>m.box.querySelector(q);
  const paint=()=>{ $("#qRows").innerHTML=rows.map((r,i)=>"<div class='qc-row'><span>"+h(T(r.t))+"</span><span class='qc-b'>"+[["p","✓ "+T("Pass")],["f","✗ "+T("Fail")],["n",T("N/A")]].map(b=>"<button type='button' class='"+(r.r===b[0]?"on "+b[0]:"")+"' data-qr='"+i+"' data-v='"+b[0]+"'>"+h(b[1])+"</button>").join("")+"</span>"+(r.r==="f"?"<input class='qc-n' data-qn='"+i+"' placeholder='"+h(T("What is wrong?"))+"' value='"+h(r.note)+"'>":"")+"</div>").join("");
    $("#qRows").querySelectorAll("[data-qr]").forEach(b=>b.onclick=()=>{ rows[+b.dataset.qr].r=b.dataset.v; paint(); }); $("#qRows").querySelectorAll("[data-qn]").forEach(x=>x.oninput=()=>{ rows[+x.dataset.qn].note=x.value; }); };
  $("#qTrade").onchange=e=>{ trade=e.target.value; rows=QC_TPL[trade].map(t=>({t,r:"",note:""})); paint(); };
  $("#qAddRow").onclick=()=>{ const v=$("#qExtra").value.trim(); if(!v) return; rows.push({t:v,r:"",note:""}); $("#qExtra").value=""; paint(); };
  let files=[]; if($("#qPh")) $("#qPh").onchange=e=>{ files=[...e.target.files]; $("#qPhN").textContent=files.length+" "+T("photos"); };
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); paint();
  $("[data-ok]").onclick=()=>{ if(!rows.length||rows.some(r=>!r.r)) return toast(T("Mark every check as pass, fail or N/A"));
    const loc=$("#qPlace").value; const d={date:$("#qDate").value,loc,locName:placeEn(loc),trade,items:rows.map(r=>({t:r.t,r:r.r,note:r.note})),note:$("#qNote").value.trim(),fixBy:$("#qFix").value,assignee:$("#qWho").value.trim()};
    d.result=rows.some(r=>r.r==="f")?"rework":"ok"; m.close();
    guard(async()=>{ if(files.length){ toast(T("Uploading photos…")); d.photos=await uploadPhotos(files); } const rec=await qAdd("qc",d);
      for(const r of rows.filter(x=>x.r==="f")) await qAdd("df",{qcId:rec.id,loc:d.loc,locName:d.locName,trade,text:T(r.t)+(r.note?" — "+r.note:""),status:"open",fixBy:d.fixBy,assignee:d.assignee});
      render(); toast(T(d.result==="ok"?"Inspection approved":"Saved — defects added to the list")); }); };
}
async function dfNew(){ const locs=qLocs(); const f=await openModal({title:T("Defect"),ok:T("Save"),fields:[{name:"text",label:"What is wrong?",placeholder:"e.g. Hollow tiles near the door"},{name:"loc",label:"Place",type:"select",value:locs[0]?locs[0].value:"",options:locs},{name:"trade",label:"Work",type:"select",value:"Other",options:Object.keys(QC_TPL).map(k=>({value:k,label:T(k)}))},{name:"fixBy",label:"Fix by",type:"date",value:addDays(today_(),3)},{name:"who",label:"Who fixes it (optional)"}]});
  if(!f||!f.text.trim()) return; await qAdd("df",{text:f.text.trim(),loc:f.loc,locName:placeEn(f.loc),trade:f.trade,fixBy:f.fixBy,assignee:f.who,status:"open"}); render(); toast(T("Saved")); }
async function dfSet(id,st){ const d=QS().df.find(x=>x.id===id); if(!d) return; const w=who_(); const upd={status:st}; if(st==="fixed"){ upd.fixedBy=w.by; upd.fixedAt=Date.now(); } if(st==="closed"){ upd.closedBy=w.by; upd.closedAt=Date.now(); } if(st==="open"){ upd.reopened=(d.reopened||0)+1; } await qUpd("df",d,upd); render(); }

/* ---------------- safety ---------------- */
function sfBody(){
  const S=QS(); const inc=S.sf.filter(x=>x.type==="incident"); const openInc=inc.filter(x=>x.status!=="closed"); const checks=S.sf.filter(x=>x.type==="check");
  const wk7=checks.filter(x=>x.date>=addDays(today_(),-6)); const okPct=c=>{ const it=(c.items||[]).filter(i=>i.r!=="n"); return it.length?it.filter(i=>i.r==="p").length/it.length*100:100; };
  let s="<div class='sum-strip'><div><span>"+h(T("Checks this week"))+"</span><b class='num'>"+wk7.length+"</b></div><div><span>"+h(T("Average score"))+"</span><b class='num'>"+(wk7.length?fmt(wk7.reduce((a,c)=>a+okPct(c),0)/wk7.length,0)+"%":"—")+"</b></div><div class='"+(openInc.length?"up":"")+"'><span>"+h(T("Open incidents"))+"</span><b class='num'>"+openInc.length+"</b></div><div><span>"+h(T("Days without injury"))+"</span><b class='num'>"+(()=>{ const last=inc.filter(x=>x.kind==="Injury").map(x=>x.date).sort().pop(); return last?Math.max(0,Math.floor((Date.parse(today_())-Date.parse(last))/864e5)):"—"; })()+"</b></div></div>";
  s+="<div class='btn-row st-acts'>"+(canSafety()?"<button class='btn' data-act='sfCheck'>＋ "+h(T("Daily safety check"))+"</button><button class='btn danger-ghost' data-act='sfInc'>⚠ "+h(T("Report an incident"))+"</button>":"")+(canRequest()?"<button class='btn ghost' data-act='stReq'>"+h(T("Ask to buy safety items"))+"</button>":"")+"<button class='btn ghost' data-act='qsRefresh'>↻ "+h(T("Refresh"))+"</button></div>";
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Incidents"))+"</h3></div>"+(inc.length?inc.slice(0,30).map(x=>"<div class='rq'><div class='rq-m'><b>"+h(T(x.kind))+" — "+h(x.text)+"</b><span class='muted small'>"+h([dayTx(x.date),sfPlace(x),x.people,"@"+x.by].filter(Boolean).join(" · "))+"</span>"+(x.action?"<span class='small'>"+h(T("Action taken"))+": "+h(x.action)+"</span>":"")+photoGrid(x.photos)+"</div><div class='rq-s'><span class='chip "+(x.sev==="high"?"bad":x.sev==="medium"?"warn":"muted")+"'>"+h(T({high:"High",medium:"Medium",low:"Low"}[x.sev]||"Low"))+"</span><span class='chip "+(x.status==="closed"?"ok":"warn")+"'>"+h(T(x.status==="closed"?"Closed":"Open"))+"</span></div><div class='rq-a'>"+(x.status!=="closed"&&(canSafety()||canManage())?"<button class='btn small ghost' data-act='sfClose' data-id='"+h(x.id)+"'>"+h(T("Close"))+"</button>":"")+"</div></div>").join(""):"<p class='hint'>"+h(T("No incidents. Report near misses too — they show where the next accident could happen."))+"</p>")+"</div>";
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Daily safety checks"))+"</h3></div>"+(checks.length?checks.slice(0,20).map(c=>{ const bad=(c.items||[]).filter(i=>i.r==="f"); return "<details class='qc-i'><summary><span class='chip "+(okPct(c)>=90?"ok":okPct(c)>=70?"warn":"bad")+"'>"+fmt(okPct(c),0)+"%</span><b>"+h(dayTx(c.date))+"</b><span class='muted small'>"+h([sfPlace(c),"@"+c.by].filter(Boolean).join(" · "))+(bad.length?" · ✗ "+bad.length:"")+"</span></summary><ul class='qc-l'>"+(c.items||[]).map(i=>"<li class='"+oneOf(i.r,["p","f","n"],"")+"'><b>"+({p:"✓",f:"✗",n:"–"}[i.r]||"·")+"</b> "+h(T(i.t))+(i.note?" <em>— "+h(i.note)+"</em>":"")+"</li>").join("")+"</ul>"+photoGrid(c.photos)+"</details>"; }).join(""):"<p class='hint'>"+h(T("No checks yet."))+"</p>")+"</div>";
  return s;
}
// a safety check or an incident of the whole site ("p") is not one of the whole building
const sfPlace=x=>x.loc==="p"?T("Whole site"):placeOf(x), sfPlaceEn=loc=>loc==="p"?"Whole site":placeEn(loc);
function sfCheckForm(){ const locs=[{value:"p",label:T("Whole site")}].concat(qLocs().filter(o=>o.value!=="p")); let rows=SAFETY_CHECK.map(t=>({t,r:"",note:""}));
  const m=modalShell(T("Daily safety check"),"<div class='row-fields'><label class='fld'><span>"+h(T("Place"))+"</span><select id='sPlace'>"+locs.map(o=>"<option value='"+h(o.value)+"'>"+h(o.label)+"</option>").join("")+"</select></label><label class='fld w-sm'><span>"+h(T("Date"))+"</span><input type='date' id='sDate' value='"+today_()+"'></label></div><div id='sRows' class='qc-rows'></div><label class='fld'><span>"+h(T("Notes (optional)"))+"</span><input id='sNote'></label>"+photoInput("sPh"),{ok:T("Save check"),wide:true}); const $=q=>m.box.querySelector(q);
  const paint=()=>{ $("#sRows").innerHTML=rows.map((r,i)=>"<div class='qc-row'><span>"+h(T(r.t))+"</span><span class='qc-b'>"+[["p","✓ "+T("Yes")],["f","✗ "+T("No")],["n",T("N/A")]].map(b=>"<button type='button' class='"+(r.r===b[0]?"on "+b[0]:"")+"' data-qr='"+i+"' data-v='"+b[0]+"'>"+h(b[1])+"</button>").join("")+"</span>"+(r.r==="f"?"<input class='qc-n' data-qn='"+i+"' placeholder='"+h(T("What is wrong?"))+"' value='"+h(r.note)+"'>":"")+"</div>").join("");
    $("#sRows").querySelectorAll("[data-qr]").forEach(b=>b.onclick=()=>{ rows[+b.dataset.qr].r=b.dataset.v; paint(); }); $("#sRows").querySelectorAll("[data-qn]").forEach(x=>x.oninput=()=>{ rows[+x.dataset.qn].note=x.value; }); };
  let files=[]; if($("#sPh")) $("#sPh").onchange=e=>{ files=[...e.target.files]; $("#sPhN").textContent=files.length+" "+T("photos"); };
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); paint();
  $("[data-ok]").onclick=()=>{ if(rows.some(r=>!r.r)) return toast(T("Answer every line")); const loc=$("#sPlace").value; const d={type:"check",date:$("#sDate").value,loc,locName:sfPlaceEn(loc),items:rows.map(r=>({t:r.t,r:r.r,note:r.note})),note:$("#sNote").value.trim()}; m.close();
    guard(async()=>{ if(files.length){ toast(T("Uploading photos…")); d.photos=await uploadPhotos(files); } await qAdd("sf",d); render(); toast(T("Saved")); }); }; }
function sfIncForm(){ const locs=[{value:"p",label:T("Whole site")}].concat(qLocs().filter(o=>o.value!=="p"));
  const m=modalShell(T("Report an incident"),"<div class='row-fields'><label class='fld'><span>"+h(T("Type"))+"</span><select id='iKind'>"+INC_KINDS.map(k=>"<option value='"+h(k)+"'>"+h(T(k))+"</option>").join("")+"</select></label><label class='fld w-sm'><span>"+h(T("How serious"))+"</span><select id='iSev'><option value='low'>"+h(T("Low"))+"</option><option value='medium'>"+h(T("Medium"))+"</option><option value='high'>"+h(T("High"))+"</option></select></label><label class='fld w-sm'><span>"+h(T("Date"))+"</span><input type='date' id='iDate' value='"+today_()+"'></label></div>"+
    "<div class='row-fields'><label class='fld'><span>"+h(T("Place"))+"</span><select id='iPlace'>"+locs.map(o=>"<option value='"+h(o.value)+"'>"+h(o.label)+"</option>").join("")+"</select></label><label class='fld'><span>"+h(T("People involved (optional)"))+"</span><input id='iPeople'></label></div>"+
    "<label class='fld'><span>"+h(T("What happened?"))+"</span><textarea id='iText' rows='3'></textarea></label><label class='fld'><span>"+h(T("Action taken"))+"</span><input id='iAct' placeholder='"+h(T("e.g. area closed, first aid given"))+"'></label>"+photoInput("iPh"),{ok:T("Report"),wide:true}); const $=q=>m.box.querySelector(q);
  let files=[]; if($("#iPh")) $("#iPh").onchange=e=>{ files=[...e.target.files]; $("#iPhN").textContent=files.length+" "+T("photos"); };
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  $("[data-ok]").onclick=()=>{ const text=$("#iText").value.trim(); if(!text) return toast(T("Write what happened")); const loc=$("#iPlace").value;
    const d={type:"incident",kind:$("#iKind").value,sev:$("#iSev").value,date:$("#iDate").value,loc,locName:sfPlaceEn(loc),people:$("#iPeople").value.trim(),text,action:$("#iAct").value.trim(),status:"open"}; m.close();
    guard(async()=>{ if(files.length){ toast(T("Uploading photos…")); d.photos=await uploadPhotos(files); } await qAdd("sf",d); render(); toast(T("Incident reported")); }); }; }

/* ---------------- requests to add items to the bill ---------------- */
async function addBoqReq(d){ try{ await qAdd("bq",{mat:d.mat,unit:d.unit,qty:num(d.qty),note:d.note||"",loc:d.loc||"",locName:placeOf(d,true),status:"pending"}); toast(T("Sent to the engineering manager to add to the bill")); }catch(e){ console.warn(e); } }
function boqReqCard(){ if(!P||!P.siteKey||!hasPerm("boq")) return ""; const pend=QSm.bq.filter(x=>x.status==="pending"); if(!pend.length) return "";
  const ed=hasPerm("boqEdit")&&baseCanWrite&&!sharedMode&&!adminViewing;
  return "<div class='card bq-req'><div class='card-h'><h3>"+h(T("Requests to add to the bill"))+" <span class='chip warn num'>"+pend.length+"</span></h3></div>"+pend.map(x=>"<div class='rq'><div class='rq-m'><b>"+h(T(x.mat))+"</b> <span class='num'>"+qtyOut(x.qty,x.unit)+" "+h(T(x.unit))+"</span><span class='muted small'>"+h(["@"+x.by,placeOf(x),x.note,fmtDate(x.createdAt)].filter(Boolean).join(" · "))+"</span></div><div class='rq-a'>"+(ed?"<button class='btn small' data-act='bqOk' data-id='"+h(x.id)+"'>"+h(T("Add to bill"))+"</button><button class='btn small ghost' data-act='bqNo' data-id='"+h(x.id)+"'>"+h(T("Reject"))+"</button>":"")+"</div></div>").join("")+"</div>"; }
async function bqOk(id){ const x=QSm.bq.find(y=>y.id===id); if(!x) return; const trades=[...new Set(items.map(li=>li.category||"Other").concat(["Health & Safety","Preliminaries"]))];
  const f=await openModal({title:T("Add to bill")+": "+T(x.mat),ok:T("Add to bill"),fields:[{name:"name",label:"Item",value:trTo(x.mat,"en")},{name:"trade",label:"Trade",type:"select",value:"Health & Safety",options:trades.map(t=>({value:t,label:T(t)}))},{name:"qty",label:"Quantity",type:"number",step:"any",value:x.qty},{name:"unit",label:"Unit",value:x.unit},{name:"rate",label:"Material rate (per unit)",type:"number",step:"any"},curField()]});
  if(!f) return; const d={itemId:"custom",item:f.name.trim()||x.mat,unit:f.unit.trim()||x.unit,category:f.trade,surface:"prelims",opts:{waste:0},basis:"manual",qtyMode:"manual",quantity:num(f.qty),unitCost:num(f.rate),labourRate:0,cur:normCur(f.cur),labCur:normCur(f.cur),details:T("Requested by")+" @"+x.by+(x.note?" — "+x.note:""),roomId:null,unitId:null,floorId:null};
  d.total=r2(d.quantity*d.unitCost); await saveItem(d); await qUpd("bq",x,{status:"approved",doneBy:profile?profile.username:"",doneAt:Date.now()}); logAct("Added to bill from request",d.item+" · @"+x.by); await refreshTotals(); render(); toast(T("Added to the bill")); }
async function bqNo(id){ const x=QSm.bq.find(y=>y.id===id); if(!x||!await confirmBox(T("Reject this request?"),h(T(x.mat)),T("Reject"))) return; await qUpd("bq",x,{status:"rejected",doneBy:profile?profile.username:"",doneAt:Date.now()}); render(); }

/* ---------------- wiring ---------------- */
{ const _l=loadSiteReports; loadSiteReports=async function(){ const on=here(); await _l(); if(!on()) return; const o=await loadQS(); if(on()) QSm=o; }; }
{ const _ow=openWorker; openWorker=async function(key){ await _ow(key); if(view==="worker"&&wk&&wk.key===key){ wk.QS=await loadQS(); render(); } }; }
{ const _op=openProject; openProject=async function(id){ QSm=QS0(); return _op(id); }; }
{ const _rb=renderBOQ; renderBOQ=function(){ return boqReqCard()+_rb(); }; }
{ const _ca=computeAlerts; computeAlerts=function(){ const A=_ca(); if(!P||view!=="project"||!P.siteKey) return A; try{
    const late=QSm.df.filter(d=>d.status==="open"&&d.fixBy&&d.fixBy<today_()); if(late.length&&hasPerm("plan")) A.push({lvl:"warn",t:T("Defects not fixed on time")+": "+late.length,d:late.slice(0,3).map(d=>d.text).join(" · "),go:{tab:"control",sc:"qc"}});
    const fixed=QSm.df.filter(d=>d.status==="fixed"); if(fixed.length&&hasPerm("qc")) A.push({lvl:"info",t:T("Defects waiting for your check")+": "+fixed.length,d:fixed.slice(0,3).map(d=>d.text).join(" · "),go:{tab:"control",sc:"qc"}});
    QSm.sf.filter(x=>x.type==="incident"&&x.status!=="closed").slice(0,4).forEach(x=>{ if(hasPerm("plan")) A.push({lvl:x.sev==="high"?"bad":"warn",t:T("Safety incident")+": "+T(x.kind),d:x.text+" · "+x.date,go:{tab:"control",sc:"safety"}}); });
    const bq=QSm.bq.filter(x=>x.status==="pending"); if(bq.length&&hasPerm("boqEdit")) A.push({lvl:"info",t:T("Requests to add to the bill")+": "+bq.length,d:bq.slice(0,3).map(x=>x.mat).join(" · "),go:{tab:"boq"}});
  }catch(e){} const o={bad:0,warn:1,info:2}; return A.sort((a,b)=>o[a.lvl]-o[b.lvl]); }; }
Object.assign(ACT,{
  qcNew:()=>qcForm(), dfNew:()=>dfNew(), dfFixed:d=>dfSet(d.id,"fixed"), dfClose:d=>dfSet(d.id,"closed"), dfReopen:d=>dfSet(d.id,"open"),
  sfCheck:()=>sfCheckForm(), sfInc:()=>sfIncForm(), sfClose:async d=>{ const x=QS().sf.find(y=>y.id===d.id); if(x){ await qUpd("sf",x,{status:"closed",closedBy:who_().by,closedAt:Date.now()}); render(); } },
  qsRefresh:async()=>{ if(view==="worker"&&wk) wk.QS=await loadQS(); else QSm=await loadQS(); render(); toast(T("Updated")); },
  bqOk:d=>bqOk(d.id), bqNo:d=>bqNo(d.id)
});
["qcNew","dfNew","dfFixed","dfClose","dfReopen","sfCheck","sfInc","sfClose","qsRefresh","bqOk","bqNo"].forEach(a=>RO_ACTS.add(a));

//@}