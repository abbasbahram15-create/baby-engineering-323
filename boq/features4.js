/* ============================================================
   v21 — company letterhead · undo / redo · project backup ·
         WhatsApp & QR sharing · alerts
   ============================================================ */
const safeFile=s=>String(s||"").replace(/[\\/:*?"<>|]/g,"_");
const ICO={
  wa:"<svg class='ico' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linejoin='round'><path d='M4 20l1.3-3.9A8 8 0 1 1 8 19z'/><path d='M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.6-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z' fill='currentColor' stroke='none'/></svg>",
  qr:"<svg class='ico' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><rect x='3' y='3' width='7' height='7' rx='1'/><rect x='14' y='3' width='7' height='7' rx='1'/><rect x='3' y='14' width='7' height='7' rx='1'/><path d='M14 14h3v3h-3zM20 14v1M14 20h1M18 18h3v3'/></svg>",
  undo:"<svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M9 14L4 9l5-5'/><path d='M4 9h10.5a5.5 5.5 0 0 1 0 11H11'/></svg>",
  redo:"<svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M15 14l5-5-5-5'/><path d='M20 9H9.5a5.5 5.5 0 0 0 0 11H13'/></svg>",
  print:"<svg class='ico' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><path d='M6 9V3h12v6'/><rect x='3' y='9' width='18' height='8' rx='2'/><path d='M6 14h12v7H6z'/></svg>"
};

/* ---------------- 1. COMPANY LETTERHEAD ---------------- */
let brand=null;
async function loadBrand(){ brand=null; if(!db||!uid) return; try{ const s=await db.doc("u/"+uid+"/s/brand").get(); brand=s.exists?s.data():null; }catch(e){ brand=null; } }
function hasBrand(b){ b=b||brand; return !!(b&&(String(b.name||"").trim()||b.logo)); }
function brandName(b){ b=b||brand; return hasBrand(b)&&String(b.name||"").trim()?String(b.name).trim():"B.A.B.Y Engineering"; }
function brandLines(b){ b=b||brand; if(!hasBrand(b)) return []; return [b.tagline,b.address,[b.phone,b.email,b.web].filter(x=>String(x||"").trim()).join(" · ")].map(x=>String(x||"").trim()).filter(Boolean); }
function brandColor(b){ b=b||brand; return /^#[0-9a-f]{6}$/i.test(b&&b.color||"")?b.color:"#0B5CAD"; }
function letterheadHtml(b){ b=b||brand; const c=brandColor(b);
  if(!hasBrand(b)) return "<div class='lh' style='border-color:"+c+"'><div class='lh-t'><b style='color:"+c+"'>B.A.B.Y Engineering</b></div></div>";
  return "<div class='lh' style='border-color:"+c+"'>"+(b.logo?"<img src='"+h(b.logo)+"' alt=''>":"")+"<div class='lh-t'><b style='color:"+c+"'>"+h(String(b.name||"").trim())+"</b>"+brandLines(b).map(l=>"<span>"+h(l)+"</span>").join("")+"</div></div>"; }
const LH_CSS=".lh{display:flex;align-items:center;gap:16px;border-bottom:3px solid #0B5CAD;padding-bottom:10px;margin-bottom:16px}.lh img{max-height:64px;max-width:200px;object-fit:contain}.lh-t{display:flex;flex-direction:column;gap:2px;font-size:11px;color:#3A4756}.lh-t b{font-size:19px;letter-spacing:.01em}";
function xlsBrandRows(title){ const r=[[brandName()+" — "+title]]; brandLines().forEach(l=>r.push([l])); return r; }

function shrinkLogo(file){
  return new Promise((res,rej)=>{
    if(file.size>8*1024*1024) return rej(new Error(T("The image is too large (max 8 MB).")));
    const fr=new FileReader(); fr.onerror=()=>rej(new Error(T("Couldn't read that image.")));
    fr.onload=()=>{ const img=new Image(); img.onerror=()=>rej(new Error(T("Couldn't read that image.")));
      img.onload=()=>{ const W=img.naturalWidth||img.width||300, H=img.naturalHeight||img.height||120; const k=Math.min(1,400/W,160/H);
        const cv=document.createElement("canvas"); cv.width=Math.max(1,Math.round(W*k)); cv.height=Math.max(1,Math.round(H*k));
        const cx=cv.getContext("2d"); cx.drawImage(img,0,0,cv.width,cv.height);
        let out=cv.toDataURL("image/png");
        if(out.length>90000){ const c2=document.createElement("canvas"); c2.width=cv.width; c2.height=cv.height; const x2=c2.getContext("2d"); x2.fillStyle="#fff"; x2.fillRect(0,0,c2.width,c2.height); x2.drawImage(cv,0,0); out=c2.toDataURL("image/jpeg",0.82); }
        res(out); };
      img.src=fr.result; };
    fr.readAsDataURL(file); });
}
//@{full
const BRAND_NOTE="Your company name and logo appear at the top of the tender document, printed payment certificates and Excel files.";
//@}
//@{boq
const BRAND_NOTE="Your company name and logo appear at the top of the tender document and the Excel files.";
//@}
function editBrand(){
  const b=Object.assign({name:"",tagline:"",address:"",phone:"",email:"",web:"",color:"#0B5CAD",logo:""},brand||{});
  const fld_=(k,l,ph,type)=>"<label class='fld'><span>"+h(T(l))+"</span><input data-bk='"+k+"' type='"+(type||"text")+"' value='"+h(b[k]||"")+"' placeholder='"+h(ph?T(ph):"")+"'></label>";
  const body="<p class='hint'>"+h(T(BRAND_NOTE))+"</p>"+
    "<div class='lh-edit'><div class='lh-logo' id='lhLogo'></div><div class='lh-btns'><label class='btn small ghost'>"+h(T("Upload logo"))+"<input type='file' accept='image/png,image/jpeg,image/webp,image/svg+xml' hidden id='lhFile'></label><button type='button' class='btn small danger-ghost' id='lhRm'>"+h(T("Remove logo"))+"</button><em class='hint'>"+h(T("PNG or JPG. A wide logo on a white or clear background works best."))+"</em></div></div>"+
    "<div class='row-fields'>"+fld_("name","Company name","e.g. Baran Construction Co.")+fld_("tagline","Licence / registration no. (optional)")+"</div>"+
    fld_("address","Address","e.g. 60m Street, Erbil")+
    "<div class='row-fields'>"+fld_("phone","Phone","+964 750 000 0000","tel")+fld_("email","Company email","","email")+fld_("web","Website (optional)")+"<label class='fld w-xs'><span>"+h(T("Colour"))+"</span><input data-bk='color' type='color' value='"+h(brandColor(b))+"'></label></div>"+
    "<h4 class='sub-h'>"+h(T("Preview"))+"</h4><div class='lh-prev' id='lhPrev'></div>";
  const m=modalShell(T("Company letterhead"),body,{ok:T("Save letterhead"),wide:true});
  const $=q=>m.box.querySelector(q);
  const read=()=>{ m.box.querySelectorAll("[data-bk]").forEach(el=>{ b[el.dataset.bk]=el.value; }); };
  const paint=()=>{ read(); $("#lhLogo").innerHTML=b.logo?"<img src='"+h(b.logo)+"' alt=''>":"<span>"+h(T("Logo"))+"</span>"; $("#lhRm").hidden=!b.logo;
    $("#lhPrev").innerHTML=hasBrand(b)?letterheadHtml(b):"<p class='hint'>"+h(T("Add your company name or logo to see the preview."))+"</p>"; };
  m.box.querySelectorAll("[data-bk]").forEach(el=>el.addEventListener("input",paint));
  $("#lhFile").addEventListener("change",async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; try{ b.logo=await shrinkLogo(f); paint(); }catch(err){ toast(err.message); } });
  $("#lhRm").onclick=()=>{ b.logo=""; paint(); };
  m.box.querySelectorAll("[data-x]").forEach(x=>x.onclick=m.close);
  m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  $("[data-ok]").onclick=()=>guard(async()=>{ read(); const d={name:String(b.name||"").trim().slice(0,120),tagline:String(b.tagline||"").trim().slice(0,160),address:String(b.address||"").trim().slice(0,200),phone:String(b.phone||"").trim().slice(0,60),email:String(b.email||"").trim().slice(0,120),web:String(b.web||"").trim().slice(0,120),color:brandColor(b),logo:b.logo||"",updatedAt:Date.now()};
    await db.doc("u/"+uid+"/s/brand").set(d); brand=d; m.close(); toast(T("Letterhead saved")); });
  paint();
}

/* ---------------- 2. UNDO / REDO ----------------
   Every write to the open project goes through a thin wrapper around the
   database. Of every document a step touches it keeps what stood there before
   and what the step wrote. One click or one form = one step. Undo puts back
   what the step wrote itself, as long as nobody changed it later (the rules
   are in oq_core.js).                                                        */
const UNDO=[], REDO=[]; let UG=null, ugTimer=null, ugMute=0;
function undoAllowed(){ return !!P && canWrite && !sharedMode && !adminViewing && (view==="project"||view==="sitemode"); }
function ugWatch(path){ if(ugMute||!projRoot||!undoAllowed()) return false; if(path!==projRoot && path.indexOf(projRoot+"/")!==0) return false; return !/^\/log\//.test(path.slice(projRoot.length)); }
function ugGroup(){ if(!UG){ UG={ops:new Map(),now:new Map(),depth:0}; } if(!UG.depth){ clearTimeout(ugTimer); ugTimer=setTimeout(ugFlush,900,1); } return UG; }
function ugBegin(){ if(UG&&!UG.depth) ugFlush(); const g=ugGroup(); g.depth++; clearTimeout(ugTimer); }
function ugEnd(){ if(!UG) return; UG.depth=Math.max(0,UG.depth-1); if(!UG.depth){ clearTimeout(ugTimer); ugTimer=setTimeout(ugFlush,500,1); } }
function ugFlush(timed){ clearTimeout(ugTimer); if(!UG) return; const g=UG; if(timed===1&&[...g.ops.values()].includes(undefined)){ ugTimer=setTimeout(ugFlush,300,1); return; }   // the old value is still on its way
  UG=null; const ops=[...g.ops.entries()].filter(e=>e[1]!==undefined).map(e=>ugOp(e[0],e[1],g.now.get(e[0]),e[0]===projRoot)).filter(Boolean);
  if(!ops.every(ugSums)){ UNDO.push({ops,curs:projCurs(P).join()}); if(UNDO.length>40) UNDO.shift(); REDO.length=0; } updUndoBtns(); }
// the project stands in another place or has other currencies now: what was done before cannot be taken back any more
function ugForget(){ clearTimeout(ugTimer); UG=null; UNDO.length=0; REDO.length=0; updUndoBtns(); }
// the value before the change: from the server, or without signal from what the server sent last (old in features13.js). Not known = no step: a part of a record is never put back as the whole.
// It is handed on only when the server said it: a save asks the server about papers (oqPaper), and what this page remembers is no answer
async function ugRecord(ref,path,g,till,near){ const how={}; let v; try{ v=await ref.old(till,near,how); }catch(e){} if(v===undefined) g.ops.delete(path); else g.ops.set(path,v); return how.server?v:undefined; }
function wrapDb(raw){
  if(!raw||raw.__undoWrap) return raw;
  const pass=(t,k)=>{ const v=t[k]; return typeof v==="function"?v.bind(t):v; };
  // a failed call says whether it was a write or a read (e.__op, for errSentence); a refused write leaves no step for Undo
  const fail=(e,op)=>{ const x=e&&typeof e==="object"?e:new Error(String(e)); if(!x.__op) x.__op=op; throw x; };
  const docW=path=>{ const ref=raw.doc(path); return new Proxy({},{get(_,k){ if(k==="set"||k==="update"||k==="delete") return async(...a)=>{ if(busy) saveMark(true); const g=ugWatch(path)?ugGroup():null, had=!g||g.ops.has(path), was=g&&g.now.get(path); if(g) g.now.set(path,ugNow(was,k,a[0])); if(!had){ g.ops.set(path,undefined); a.push((till,near)=>ugRecord(ref,path,g,till,near)); } try{ return await ref[k](...a); }catch(e){ if(!had) g.ops.delete(path); if(was) g.now.set(path,was); fail(e,"write"); } };
    if(k==="get") return async()=>{ try{ return await ref.get(); }catch(e){ fail(e,"read"); } }; return pass(ref,k); }}); };
  const colW=path=>{ const ref=raw.collection(path); return new Proxy({},{get(_,k){
    if(k==="get") return async()=>{ try{ return await ref.get(); }catch(e){ fail(e,"read"); } };
    if(k==="add") return async(...a)=>{ if(busy) saveMark(true); let r; try{ r=await ref.add(...a); }catch(e){ fail(e,"write"); } try{ const p=path+"/"+r.id; if(r&&r.id&&ugWatch(p)){ const g=ugGroup(); if(!g.ops.has(p)){ g.ops.set(p,null); g.now.set(p,ugNow(null,"set",a[0])); } } }catch(e){} return r; };
    if(k==="doc") return id=>docW(path+"/"+id);
    return pass(ref,k); }}); };
  return new Proxy({},{get(_,k){ if(k==="__undoWrap") return true; if(k==="doc") return docW; if(k==="collection") return colW; return pass(raw,k); }});
}
async function reloadKeep(){
//@{full
  const keep={tab,sel:Object.assign({},sel),scView,certSel,boqScope,boqGroup,v:view}; const u=UNDO.slice(), r=REDO.slice();
//@}
//@{boq
  const keep={tab,sel:Object.assign({},sel),boqScope,boqGroup,v:view}; const u=UNDO.slice(), r=REDO.slice();
//@}
  const dr=tracerTarget&&{tracer,tracerTarget,aiReview}, root=projRoot;   // the drawing that rooms are being taken from
  await openProject(P.id);
  if(dr&&floors.some(x=>x.id===dr.tracerTarget.floorId)&&(!dr.tracerTarget.unitId||units.some(x=>x.id===dr.tracerTarget.unitId))){ tracer=dr.tracer; tracerTarget=dr.tracerTarget; aiReview=dr.aiReview;
    ((tracer||{}).polys||[]).forEach(q=>{ if(q.rid) q.accepted=rooms.some(r=>r.id===q.rid); }); }
  if(projRoot===root){ UNDO.length=0; UNDO.push(...u); REDO.length=0; REDO.push(...r); } else ugForget();
//@{full
  tab=keep.tab; scView=keep.scView; certSel=keep.certSel; boqScope=keep.boqScope; boqGroup=keep.boqGroup; sel=keep.sel;
//@}
//@{boq
  tab=keep.tab; boqScope=keep.boqScope; boqGroup=keep.boqGroup; sel=keep.sel;
//@}
  const ok=sel.type==="project"||(sel.type==="room"&&rooms.some(x=>x.id===sel.id))||(sel.type==="unit"&&units.some(x=>x.id===sel.id))||(sel.type==="floor"&&floors.some(x=>x.id===sel.id)); if(!ok) sel={type:"project",id:null};
  if(boqScope!=="all" && !(boqScope.startsWith("f:")?floors.some(f=>"f:"+f.id===boqScope):units.some(x=>"u:"+x.id===boqScope))) boqScope="all";
  if(keep.v==="sitemode") view="sitemode";
  render(); window.scrollTo(0,0);
}
async function doUndo(redo){
  if(!undoAllowed()) return; ugFlush();
  const from=redo?REDO:UNDO, to=redo?UNDO:REDO; const g=from.pop();
  const NO_LINE=redo?"No connection. Nothing was redone.":"No connection. Nothing was undone.", LATER=redo?"Not redone: it was changed later on another device or by another person.":"Not undone: it was changed later on another device or by another person.";
  const back1=()=>{ from.push(g); updUndoBtns(); toast(T(NO_LINE)); }, stays=async why=>{ await movedOn(why); updUndoBtns(); };   // nothing is known now: the step stays | it cannot be taken back any more
  if(!g){ toast(T(redo?"Nothing to redo":"Nothing to undo")); updUndoBtns(); return; }
  // first what is there now, of every record: if one of them is not known, nothing is undone
  const ops=g.ops.slice().reverse(), curs=[]; for(const op of ops) curs.push(await db.doc(op.path).old());
  const near=!navigator.onLine||!netOnline||OQ.waiting.length>0, inMem=p=>p===projRoot||/^\/(floors|units|rooms|lineItems)\/[^/]+$/.test(p.slice(projRoot.length));
  if(curs.includes(undefined)||near&&!ops.every(op=>inMem(op.path))) return back1();
  // all of the step or nothing: somebody changed the same thing later, or the project moved or changed its currencies in another window
  const at=ops.findIndex(op=>op.path===projRoot), home=at<0?await projDoc().old():curs[at], moved=home!==undefined&&(!home||home.kind==="teamref"||!!home.convJob||projCurs(home).join()!==g.curs), plan=moved?[]:ops.map((op,i)=>ugBack(op,curs[i]));
  if(moved||plan.some(b=>b.no)){ if(moved) ugForget(); return stays(LATER); }
  // issued, or a draft again: not under a later certificate that is issued, because that one counts on this one, and not when money came in for it (a part of it leaves no mark on the
  // certificate). All certificates and receipts are read for it now, and the certificate is looked at as it stands in that list
  const turn=ops.map((op,i)=>i).filter(i=>plan[i].act&&oqCert(ops[i].path)&&ops[i].f&&ops[i].f.includes("status")); if(turn.length){ let L=null, R=null; try{ [L,R]=await Promise.all([getAll("certs"),getAll("receipts")]); }catch(e){ if(!readErr(e)) throw e; }
    if(!L||!R||!netOnline) return back1();
    for(const i of turn){ const id=ops[i].path.split("/").pop(), c=L.find(c=>c.id===id)||null; curs[i]=c&&ugPick(c,Object.keys(c).filter(k=>k!=="id")); const b=plan[i]=ugBack(ops[i],curs[i]); if(b.no) return stays(LATER);
      if(b.act&&L.some(x=>x.status==="issued"&&num(x.no)>num(c.no))) return stays("A later certificate is already issued, so this one stays as it is.");
      if(b.act&&b.data.status==="draft"&&R.some(r=>r.certId===id)) return stays("Money was already received for this certificate, so it stays as it is."); } }
  ugMute++; const back=[]; let n=0; const kept=()=>{ if(back.length) to.push({ops:back.reverse(),curs:g.curs}); };
  try{
    // a certificate is written now or not at all, and only while it is still the one looked at (write in oq_core.js)
    try{ for(let i=0;i<ops.length;i++){ const b=plan[i], ref=db.doc(ops[i].path), how=oqCert(ops[i].path)?[{how:{once:1,as:oqMark(curs[i])}}]:[]; if(!b.act) continue; if(b.act==="delete") await ref.delete(...how); else await ref[b.act](b.data,...how); back.push(b.redo); if(!ugSums(ops[i])) n++; } }
    catch(e){ if(e.code==="moved"){ kept(); return await stays(LATER); } if(!back.length&&netErr(e)) return back1(); from.push(g); kept(); throw e; }   // cut in the middle: the next press takes back the rest
    kept(); shareDirty=true;
    // without signal the project cannot be read again: the change goes into the copy on the screen, and the reading follows when the list is through. What the plan said about rooms in one space may be true again: say it again
    wlShared=""; let ok=false; if(navigator.onLine&&netOnline) try{ ok=await readAgain(); }catch(e){ if(!netErr(e)) throw e; }
    if(!ok){ const b=plan[at]; if(b&&b.act==="update") Object.assign(P,b.data); else if(b&&b.data) P=Object.assign({},b.data,{id:P.id},P.teamKey?{teamKey:P.teamKey}:null); listsNear(); oqOwe=openPlace(); render(); }
    if(plan.some(b=>b.sums)&&P&&view!=="home"){ await refreshTotals(); render(); }   // somebody else counted meanwhile, with the change that is gone now
//@{full
    if(P.siteKey && typeof publishSite==="function") publishSite().catch(()=>{});
//@}
  } finally{ ugMute--; }
  toast(T(redo?"Redone":"Undone")+(n?" · "+n+" "+T(n===1?"change":"changes"):"")); updUndoBtns();
}
function undoBtns(){ return "<span class='ur'><button class='icon-round ur-btn' data-act='undo' aria-label='Undo' title='Undo (Ctrl+Z)'"+(UNDO.length||(UG&&UG.ops.size)?"":" disabled")+">"+ICO.undo+"</button><button class='icon-round ur-btn' data-act='redo' aria-label='Redo' title='Redo (Ctrl+Y)'"+(REDO.length?"":" disabled")+">"+ICO.redo+"</button></span>"; }
function updUndoBtns(){ const u=document.querySelector("[data-act=undo]"), r=document.querySelector("[data-act=redo]"); if(u) u.disabled=!(UNDO.length||(UG&&UG.ops.size)); if(r) r.disabled=!REDO.length; }
document.addEventListener("keydown",e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey) return; const k=(e.key||"").toLowerCase(); if(k!=="z"&&k!=="y") return;
  if(e.target&&e.target.closest&&e.target.closest("input,textarea,select,[contenteditable='true']")) return;
  if(document.querySelector(".modal-ov")||!undoAllowed()) return;
  e.preventDefault(); guard(()=>doUndo(k==="y"||e.shiftKey));
});

/* ---------------- 3. PROJECT BACKUP FILE ---------------- */
const BK_COLS=SUBCOLS.filter(n=>n!=="members");
//@{full
// the file holds everything, also wages, money received and certificates: only for those who may see all of it
const BK_SEE=["prices","boq","plan","certs","cash","payroll","docs"], seesAll=()=>BK_SEE.every(hasPerm);
function backupAllowed(){ return !!P && view==="project" && !sharedMode && canExport && !!downloadsCap && isPriceRole() && seesAll(); }
const bkMore=cnt=>" · "+h(T("Certificates"))+": "+cnt("certs"), bkNote=()=>"";
//@}
//@{boq
// this app shows the bill only; a file of the full app holds more
const BK_OWN=["lineItems","rooms","units","floors","versions","log"], bkMore=()=>"", bkNote=cnt=>BK_COLS.some(k=>!BK_OWN.includes(k)&&cnt(k))?"<p class='hint'>"+h(T("The file also holds records that only the full app shows, like certificates and payments. They are kept."))+"</p>":"";
function backupAllowed(){ return !!P && view==="project" && !sharedMode && canExport && !!downloadsCap; }
//@}
// what belongs to the original alone: the keys of its links (client, share, team, site), marks and copies. Neither the file nor the restored project holds it
const bkMeta=d=>{ const o=Object.assign({},d); Object.keys(o).forEach(k=>{ if(/Key$|^__/.test(k)||["id","shareChunks","sharedAt","teamOwner","siteChunks","progressPct","kind","restoring","siteOld"].includes(k)||k==="convJob"&&!o[k]) delete o[k]; }); return o; };
// the whole project in one file, or an error: a list that could not be read is not left out in silence
async function backupFile(){ const w=await wholeProject(projRoot,BK_COLS), out={app:"B.A.B.Y Engineering",kind:"project-backup",v:1,exportedAt:new Date().toISOString(),by:profile?profile.username:"",records:w.n,project:bkMeta(w.data),cols:w.cols};
  return {filename:"B.A.B.Y backup - "+safeFile(P.name)+" - "+new Date().toISOString().slice(0,10)+".json",data:new Blob([JSON.stringify(out)],{type:"application/json"})}; }
async function backupProject(){
  if(!backupAllowed()) return toast(T("Backups are for the project owner and for people who may see everything in the project."));
  toast(T("Preparing backup…"));
  let f; try{ f=await backupFile(); }catch(e){ if(saveErr(e)!=="net") throw e; return toast(T("No connection. The backup was not made.")); }
  try{ await downloadsCap.save(f); toast(T("Backup file saved")); }catch(e){ toast("Download was cancelled"); }
}
function pickBackup(){
  if(!baseCanWrite||sharedMode) return toast("View only. Ask the owner for edit access.");
  const inp=document.createElement("input"); inp.type="file"; inp.accept=".json,application/json"; inp.style.display="none"; document.body.appendChild(inp);
  inp.addEventListener("change",()=>{ const f=inp.files&&inp.files[0]; inp.remove(); if(f) guard(()=>restoreBackup(f)); });
  inp.click();
}
async function restoreBackup(file){
  if(file.size>40*1024*1024) return toast(T("That file is not a B.A.B.Y Engineering backup."));
  let d=null; try{ d=JSON.parse(await file.text()); }catch(e){ d=null; }
  if(!d||d.kind!=="project-backup"||!d.project||typeof d.project!=="object"||!d.cols||typeof d.cols!=="object") return toast(T("That file is not a B.A.B.Y Engineering backup."));
  const cnt=k=>Array.isArray(d.cols[k])?d.cols[k].length:0; const pr=d.project;
  const ok=await openModal({title:T("Restore backup?"),ok:T("Restore"),message:"<div class='bk-sum'><b>"+h(pr.name||T("Project"))+"</b><span>"+h(T("Saved"))+" "+h(fmtDate(Date.parse(d.exportedAt)||0))+(d.by?" · @"+h(d.by):"")+"</span><span class='num'>"+h(T("Rooms"))+": "+cnt("rooms")+" · "+h(T("Items"))+": "+cnt("lineItems")+bkMore(cnt)+"</span></div><p class='hint'>"+h(T("It is added as a new project. Your existing projects are not changed."))+"</p>"+bkNote(cnt)});
  if(ok===null) return;
  const meta=bkMeta(pr);   // a file made by 3.2.1 still holds the keys
  Object.assign(meta,{kind:"project",name:String(pr.name||T("Project")).slice(0,140)+" ("+T("restored")+")",updatedAt:Date.now(),restoredAt:Date.now(),restoring:true});   // the mark goes last: a copy that was cut in the middle can be told from a whole one
  const ref=await db.collection(SPACE()+"/p").add(meta); const root=ownRoot(ref.id); let i=0;
  for(const c of BK_COLS){ const list=d.cols[c]; if(!Array.isArray(list)) continue;
    for(const x of list){ if(!x||typeof x.id!=="string"||!/^[A-Za-z0-9_-]{1,64}$/.test(x.id)||!x.data||typeof x.data!=="object") continue; await db.doc(root+"/"+c+"/"+x.id).set(x.data); if(++i%50===0) toast(T("Restoring…")+" "+i); } }
  await db.doc(root).update({restoring:null}); await loadProjects(); toast(T("Backup restored")); await openProject(ref.id);
}

/* ---------------- 4. WHATSAPP & QR ---------------- */
if(typeof qrcode!=="undefined" && qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs["UTF-8"]) qrcode.stringToBytes=qrcode.stringToBytesFuncs["UTF-8"];
function qrSvg(text,size){
  const q=qrcode(0,"M"); q.addData(text); q.make(); const n=q.getModuleCount(), M=4, N=n+2*M; let d="";
  for(let r=0;r<n;r++) for(let c=0;c<n;c++) if(q.isDark(r,c)) d+="M"+(c+M)+" "+(r+M)+"h1v1h-1z";
  return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 "+N+" "+N+"' width='"+(size||240)+"' height='"+(size||240)+"' shape-rendering='crispEdges' role='img' aria-label='QR code'><rect width='"+N+"' height='"+N+"' fill='#fff'/><path d='"+d+"' fill='#0E1620'/></svg>";
}
const waUrl=t=>"https://wa.me/?text="+encodeURIComponent(latinDigits(t));
function waLink(text,cls,label){ const a=document.createElement("a"); a.className=cls||"btn wa"; a.href=waUrl(text); a.target="_blank"; a.rel="noopener noreferrer"; a.innerHTML=ICO.wa+"<span>"+h(T(label||"WhatsApp"))+"</span>"; return a; }
function copyText(t,ta){ try{ navigator.clipboard.writeText(t).then(()=>toast("Copied"),()=>{ if(ta) ta.select(); toast("Press Ctrl+C to copy"); }); }catch(e){ if(ta) ta.select(); toast("Press Ctrl+C to copy"); } }
function waModal(title,text){ text=latinDigits(text);
  const m=modalShell(title,"<p class='hint'>"+h(T("Check the message, then send it. WhatsApp opens in a new tab, where you choose the chat or group."))+"</p><textarea id='waText' class='notr wa-ta' rows='11' spellcheck='false'>"+h(text)+"</textarea>",{ok:T("Send on WhatsApp"),cancel:T("Close")});
  const ta=m.box.querySelector("#waText"); const ok=m.box.querySelector("[data-ok]"); const a=waLink(text,"btn wa","Send on WhatsApp"); a.setAttribute("data-ok",""); ok.replaceWith(a);
  ta.addEventListener("input",()=>{ a.href=waUrl(ta.value); });
  a.addEventListener("click",()=>setTimeout(()=>{ m.close(); toast(T("WhatsApp opened in a new tab")); },60));
  const cp=document.createElement("button"); cp.type="button"; cp.className="btn ghost"; cp.textContent=T("Copy message"); cp.onclick=()=>copyText(ta.value,ta); a.before(cp);
  if(navigator.share){ const sh=document.createElement("button"); sh.type="button"; sh.className="btn ghost"; sh.textContent=T("Share…"); sh.onclick=()=>navigator.share({text:ta.value}).catch(()=>{}); a.before(sh); }
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  ta.focus(); ta.setSelectionRange(0,0);
}
function qrModal(title,url,note){
  const m=modalShell(title,"<div class='qr-box'><div class='qr-img'>"+qrSvg(url,240)+"</div><p class='hint'>"+h(T(note||"Scan with the phone camera to open the link."))+"</p><div class='copy-row' data-enh='1'><input readonly value='"+h(url)+"' class='notr'><button type='button' class='btn' data-qc>"+h(T("Copy"))+"</button></div></div>",{ok:T("Save QR image"),cancel:T("Close")});
  m.box.querySelector("[data-qc]").onclick=()=>copyText(url,m.box.querySelector(".qr-box input"));
  const row=m.box.querySelector(".modal-f"); row.insertBefore(waLink((P?P.name+"\n":"")+title+": "+url,"btn ghost wa"),row.querySelector("[data-ok]"));
  m.box.querySelector("[data-ok]").onclick=async()=>{ if(!downloadsCap) return toast("Downloads aren't available in this view");
    const svg=qrSvg(url,720); const img=new Image(); img.onload=async()=>{ const cv=document.createElement("canvas"); cv.width=cv.height=720; const cx=cv.getContext("2d"); cx.fillStyle="#fff"; cx.fillRect(0,0,720,720); cx.drawImage(img,0,0,720,720);
      cv.toBlob(async bl=>{ try{ await downloadsCap.save({filename:"QR - "+safeFile((P?P.name+" - ":"")+title)+".png",data:bl}); toast("Saved"); }catch(e){ toast("Download was cancelled"); } },"image/png"); };
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg); };
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
}
function linkLabel(u){ return /#w-/.test(u)?"Site link":/#t-/.test(u)?"Team link":/#s-/.test(u)?"View-only link":"Link"; }
// adds QR + WhatsApp buttons next to every invite / share link, wherever it is shown
function enhanceLinks(root){
  root.querySelectorAll(".copy-row:not([data-enh])").forEach(row=>{ const inp=row.querySelector("input"); if(!inp||inp.value.indexOf(APP_URL)!==0) return; row.dataset.enh="1";
    const lbl=T(linkLabel(inp.value));
    const q=document.createElement("button"); q.type="button"; q.className="btn ghost sq"; q.title=T("Show QR code"); q.setAttribute("aria-label",T("Show QR code")); q.innerHTML=ICO.qr; q.onclick=e=>{ e.stopPropagation(); qrModal(lbl,inp.value,/#w-|#t-/.test(inp.value)?"Team members scan this with their phone camera, sign in and enter their username and access code.":null); };
    const w=document.createElement("button"); w.type="button"; w.className="btn ghost sq wa-c"; w.title=T("Send on WhatsApp"); w.setAttribute("aria-label",T("Send on WhatsApp")); w.innerHTML=ICO.wa; w.onclick=e=>{ e.stopPropagation(); waModal(lbl,T("B.A.B.Y Engineering — {0}").replace("{0}",P?P.name:"")+"\n"+lbl+": "+inp.value); };
    row.append(q,w); });
  const cm=root.querySelector("#codeMsg:not([data-enh])"); if(cm){ cm.dataset.enh="1"; cm.style.height="auto"; cm.style.height=(cm.scrollHeight+2)+"px"; const cc=root.querySelector("#codeCopy"); if(cc){ const a=waLink(cm.value,"btn ghost wa","Send on WhatsApp"); const wrap=document.createElement("div"); wrap.className="btn-row"; cc.replaceWith(wrap); wrap.append(cc,a); } }
}
{ let raf=0; new MutationObserver(()=>{ if(raf) return; raf=requestAnimationFrame(()=>{ raf=0; enhanceLinks(document.body); }); }).observe(document.body,{childList:true,subtree:true}); }

function boqWaText(){
  const paper=tenderPaper(); const TS=pots(()=>tenderOf(boqRows(items).reduce((a,x)=>a+x.amt,0)));
  const area=rooms.reduce((s,r)=>s+num(r.floorAreaM2)*roomMult(r),0); const tot=pk(TS,"total");
  const L=["*"+brandName()+"*","*"+T("Bill of quantities")+" — "+P.name+"*"];
  if(P.client) L.push(T("Client")+": "+P.client); if(P.location) L.push(T("Location")+": "+P.location);
  L.push(T("Built area")+": "+fmt(area,1)+" m²","","*"+T("Tender price")+":* "+fmtPair(tot));
  if(area>0) L.push(T("Tender price per m²")+": "+fmtPair(pMul(tot,1/area)));
  if(paper.trades.length){ L.push("",T("By trade")+":"); paper.trades.forEach(t=>L.push("• "+T(t.trade)+": "+fmtPair(t.amt))); if(!pZero(paper.rounding)) L.push("• "+T("Rounding")+": "+fmtPair(paper.rounding)); }
  L.push("",T("Date")+": "+fmtDate(Date.now())+(profile?" · "+profile.name:""));
  return L.join("\n");
}
//@{full
function certWaText(c){
  const k=certCalc(c); const K=pots(()=>certCalc(c)); const p=key=>fmtPair(pk(K,key));
  const L=["*"+brandName()+"*","*"+T("Interim payment certificate No. {0}").replace("{0}",c.no)+" — "+P.name+"*",T("Date")+": "+dayTx(c.date)+" · "+T(c.status==="draft"?"draft":"issued")];
  const less=(l,v)=>L.push(T(l)+": "+fmtNeg(typeof v==="string"?pk(K,v):v));   // the same lines as on the paper, so that the client can add them up
  if(k.sums) L.push(T("Work complete")+": "+fmt(k.overall,1)+"%"); L.push("");
  if(k.sums){ L.push(T("Value of work done to date")+": "+p("work")); if(k.mos) L.push(T("Materials on site")+": "+p("mos")); if(k.less) less(CERT_LESS,"less"); if(k.mos||k.less) L.push(T("Gross value to date")+": "+p("gross"));
    if(!pZero(pk(K,"retention"))) less("Less retention","retention"); if(k.advRec) less("Less advance payment recovered","advRec"); if(k.penalties) less("Less delay penalties","penalties"); }
  L.push(T("Net value to date")+": "+p("netToDate")); less("Less previously certified","prevNet");
  if(!pZero(taxCut(K))) less("Less tax",taxCut(K)); if(!pZero(taxBack(K))) L.push(T("Tax given back")+": "+fmtPair(taxBack(K)));
  L.push("*"+T("Amount payable this certificate")+":* "+p("payable"));
  const pay=certSt().by[c.id]; if(pay&&pay.st!=="open") L.push("*"+payWord(pay)+"*"+(pay.st==="paid"&&pay.at?": "+fmtDate(pay.at):"")); if(pay) L.push(...payLines(pay));
  return L.join("\n");
}
function certDocHtml(c){
  const k=certCalc(c); const K=pots(()=>certCalc(c)); const rp=(i,f)=>k.lines?fmtPair({IQD:K.IQD.rows[i][f],USD:K.USD.rows[i][f]}):"—"; const P2=key=>h(fmtPair(pk(K,key)));
  const rtl=isRTL(); const tt=s=>h(T(s)), pay=certSt().by[c.id]; let lastT=null, body="";
  k.rows.forEach((r,i)=>{ if(r.trade!==lastT){ lastT=r.trade; body+="<tr class='th'><td colspan='6'>"+h(T(r.trade))+"</td></tr>"; }
    body+="<tr><td>"+h(T(r.desc))+" <small>"+h(T(r.unit))+"</small></td><td class='n'>"+h(rp(i,"amt"))+"</td><td class='n'>"+fmt(r.pp,1)+"%</td><td class='n'>"+fmt(r.pc,1)+"%</td><td class='n'>"+h(rp(i,"v"))+"</td><td class='n'>"+h(rp(i,"period"))+"</td></tr>"; });
  const row=(l,v,neg)=>{ const p=typeof v==="string"?pk(K,v):v; return "<tr><td>"+tt(l)+"</td><td class='n'>"+h((neg?fmtNeg:fmtPair)(p))+"</td></tr>"; };
  return "<!doctype html><html lang='"+(LANG==="ckb"?"ckb":LANG)+"' dir='"+(rtl?"rtl":"ltr")+"'><head><meta charset='utf-8'><title>IPC "+c.no+" — "+h(P.name)+"</title><style>body{font-family:"+(rtl?"'Noto Sans Arabic',":"")+"'Segoe UI',Arial,sans-serif;color:#14202C;margin:0;padding:28px 36px}@page{size:A4;margin:14mm}"+LH_CSS+
    "h1{font-size:22px;margin:4px 0 2px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #c9d2dc;padding:5px 7px;text-align:start;vertical-align:top}th{background:#eef3f8}.n{text-align:end;font-variant-numeric:tabular-nums;white-space:nowrap}.th td{background:#f3f5f8;font-weight:700}.meta td{border:0;padding:2px 0}.sum{width:62%;margin:16px 0 0 auto}[dir=rtl] .sum{margin:16px auto 0 0}.sum tr.tot td{font-weight:800;font-size:13px;background:#eef3f8}.sig{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin-top:56px}.sig div{border-top:1px solid #14202C;padding-top:6px;font-size:11px}.foot{font-size:9.5px;color:#5A6878;margin-top:18px}.st{display:inline-block;border:1px solid currentColor;border-radius:99px;padding:1px 8px;font-size:11px;color:#0B5CAD}</style></head><body>"+
    letterheadHtml()+"<h1>"+tt("Interim payment certificate No. {0}").replace("{0}",c.no)+"</h1><table class='meta'><tr><td>"+tt("Project")+": <b>"+h(P.name)+"</b></td><td>"+tt("Date")+": "+h(dayTx(c.date))+"</td></tr><tr><td>"+tt("Client")+": "+h(P.client||"—")+"</td><td>"+tt("Location")+": "+h(P.location||"—")+"</td></tr><tr><td>"+(k.overall==null?"":tt("Work complete")+": "+fmt(k.overall,1)+"%")+"</td><td><span class='st'>"+(c.status==="draft"?tt("draft"):pay&&pay.st!=="open"?h(payWord(pay))+(pay.st==="paid"&&pay.at?" "+h(fmtDate(pay.at)):""):tt("issued")+" "+h(fmtDate(c.issuedAt)))+"</span></td></tr>"+(pay?payLines(pay).map(x=>"<tr><td colspan='2'>"+h(x)+"</td></tr>").join(""):"")+"</table>"+
    "<table style='margin-top:14px'><thead><tr><th>"+tt("Item")+"</th><th class='n'>"+tt("Contract amount")+"</th><th class='n'>"+tt("Previous %")+"</th><th class='n'>"+tt("Complete to date %")+"</th><th class='n'>"+tt("Value to date")+"</th><th class='n'>"+tt("This period")+"</th></tr></thead><tbody>"+body+"</tbody></table>"+
    (k.lines?"":"<p class='foot'>"+tt(CERT_OLD)+"</p>")+"<table class='sum'>"+(!k.sums?"":row("Value of work done to date","work")+(k.mos?row("Materials on site","mos"):"")+(k.less?row(CERT_LESS,"less",true):"")+row("Gross value to date","gross")+row("Less retention","retention",true)+(k.advRec?row("Less advance payment recovered","advRec",true):"")+(k.penalties?row("Less delay penalties","penalties",true):""))+row("Net value to date","netToDate")+row("Less previously certified","prevNet",true)+row("Amount due before tax","due")+(pZero(taxCut(K))?"":row("Less tax",taxCut(K),true))+(pZero(taxBack(K))?"":row("Tax given back",taxBack(K)))+"<tr class='tot'><td>"+tt("Amount payable this certificate")+"</td><td class='n'>"+P2("payable")+"</td></tr></table>"+
    "<div class='sig'><div>"+tt("Prepared by")+"<br>"+h(c.byName||(profile?profile.name:""))+"</div><div>"+tt("Checked by")+"</div><div>"+tt("Client approval")+"</div></div><p class='foot'>"+tt("The two currencies are kept separate (not converted).")+" · "+tt("Prepared with B.A.B.Y Engineering.")+"</p></body></html>";
}
async function printCert(id){ const c=certs.find(x=>x.id===id); if(!c) return; if(conBad()||payBad()) return toast(T(conBad()?CON_BAD:PAY_BAD)); if(!downloadsCap) return toast("Downloads aren't available in this view");
  try{ await downloadsCap.save({filename:brandName().replace(/[\\/:*?"<>|]/g,"_")+" - "+safeFile(P.name)+" - IPC "+c.no+".html",data:new Blob([latinDigits(certDocHtml(c))],{type:"text/html"})}); toast(T("Certificate ready. Open it and print to PDF.")); }catch(e){ toast("Download was cancelled"); } }
// "Mark as paid" is a receipt in the cash book, one for each currency that is still owed. Only a mark from before, without a receipt, can be taken back here
async function certPaid(id){ const c=certs.find(x=>x.id===id); if(!c) return; if(payBad()) return toast(T(PAY_BAD)); let k=certSt().by[id]; if(!k) return;
  if(k.hand){ if(!await confirmBox(T("Mark as not paid?"),h(T("IPC {0} goes back to waiting for payment.").replace("{0}",c.no)),T("Mark as not paid"))) return;
    await pdoc("certs",c.id).update({paidAt:null,paidNote:""}); c.paidAt=null; c.paidNote=""; logAct("Payment undone","IPC "+c.no,true); scheduleShareSync(); render(); return; }
  if(k.st==="paid") return infoBox("IPC "+c.no,h(T("This certificate is paid by a receipt. To undo it, delete the receipt in the cash book.")));
  const p=P, old=JSON.stringify(k.rest); await payRead(); if(P!==p) return; k=certSt().by[id]; if(JSON.stringify(k.rest)!==old){ render(); return toast(T("Changed on another device. Check the list again.")); }   // somebody may have entered the same money meanwhile
  for(const slot of PC) if(certSt().by[id].rest[slot]>0&&!await addReceipt({cert:id,slot})) return;
}
//@}

/* ---------------- 5. ALERTS ---------------- */
let alertsLoading=false, alertsSeen=0;
function startAlertLoad(){
  if(!P||view!=="project"||sharedMode||adminViewing||alertsLoading) return; const pid=P.id; const jobs=[];
//@{full
  if(!P.__sloaded){ P.__sloaded=true; jobs.push(loadSite(),loadVariations()); }
  if(!P.__siteLoading){ P.__siteLoading=true; jobs.push(loadMembers(),loadSiteReports(),loadSiteMoney(),loadTasks()); }
  if(!jobs.length) return updBell();
  const on=here(); alertsLoading=true; Promise.all(jobs).catch(()=>{}).then(()=>{ if(!on()) return; alertsLoading=false; if(P&&P.id===pid){ if(["site","control","schedule","team"].indexOf(tab)>=0) render(); else updBell(); } });
//@}
//@{boq
  updBell();
//@}
}
function computeAlerts(){
  const A=[]; if(!P||view!=="project"||sharedMode) return A;
//@{full
  const money=isPriceRole(); const DAYMS=864e5, now=Date.now(); const ntrade=t=>T(t||"Other");
//@}
//@{boq
  const ntrade=t=>T(t||"Other");
//@}
  const add=(lvl,t,d,go)=>A.push({lvl,t,d,go});
//@{full
  // over budget (site control: value of work done vs money spent)
  try{ if(money && siteLoaded && (siteReports.length||labourPay.length)){ const BP=pots(()=>nodeStats("p"));
    if(!BP.IQD.rep) ["IQD","USD"].forEach(c=>{ const v=num(BP[c].variance), a=num(BP[c].actual); if(a>0 && v<(c==="IQD"?-0.5:-0.005)) add("bad",T("Over budget")+" ("+curOf(c)+")",T("{0} more spent than the value of the work done").replace("{0}",moneyIn(c,-v)),{tab:"control",sc:"cost"}); }); } }catch(e){}
  // recorded costs per trade vs estimate
  try{ if(money && actuals.length){ const tr=aggregateByTrade(boqRows(items)); const est={}; tr.forEach(t=>est[t.trade]=t.amtP); const act={};
    actuals.forEach(a=>{ act[a.trade]=pAdd(act[a.trade]||pZ(),pOf(a.amount,a.cur)); });
    Object.keys(act).forEach(t=>{ const e=est[t]||pZ(), a=act[t]; ["IQD","USD"].forEach(c=>{ const ea=num(e[c]), aa=num(a[c]); if(aa<=0) return;
      if(ea<=0) add("warn",T("Spending with no estimate")+": "+ntrade(t),moneyIn(c,aa)+" "+T("spent; this trade has no price in this currency"),{tab:"site"});
      else if(aa>ea*1.0001) add("bad",T("Trade over estimate")+": "+ntrade(t),fmt(aa/ea*100,0)+"% "+T("of the estimate spent")+" · "+moneyIn(c,aa-ea)+" "+T("over"),{tab:"site"});
      else if(aa>=ea*0.9) add("warn",T("Trade near its estimate")+": "+ntrade(t),fmt(aa/ea*100,0)+"% "+T("of the estimate spent"),{tab:"site"}); }); }); } }catch(e){}
  // programme: trades behind plan
  try{ if(P.startDate && items.length){ schedTrades().filter(x=>x.status==="late").forEach(x=>add("warn",T("Late")+": "+ntrade(x.trade),fmt(x.pct,0)+"% "+T("done")+" · "+fmt(x.planned,0)+"% "+T("planned by today"),{tab:"schedule"})); } }catch(e){}
  // site tasks past their end date
  try{ if(siteLoaded && tasks.length){ const agg=siteAgg(); const late=tasks.map(t=>({t,p:taskProgress(t,agg)})).filter(x=>taskStatus(x.p,x.t.end,x.t.start)==="late");
    late.slice(0,6).forEach(x=>{ const d=Math.max(1,Math.floor((now-Date.parse(x.t.end))/DAYMS)); add(d>14?"bad":"warn",T("Late task")+": "+x.t.name,T("Should have finished")+" "+fmtDate(Date.parse(x.t.end))+" ("+d+" "+T(d===1?"day":"days")+") · "+fmt(x.p,0)+"% "+T("done")+(x.t.assignee?" · @"+x.t.assignee:""),{tab:"control",sc:"tasks"}); });
    if(late.length>6) add("warn",T("More late tasks")+": "+(late.length-6),T("Open the task list to see them all."),{tab:"control",sc:"tasks"}); } }catch(e){}
  // certificates waiting for payment
  try{ if(money){ const pay=payBad()?null:certSt().by; if(!pay&&certs.some(c=>c.status==="issued")) add("warn",T("Payment certificates"),T(PAY_BAD),{tab:"site"}); certs.filter(c=>pay&&pay[c.id]&&!pZero(pay[c.id].rest)).forEach(c=>{ const k=pay[c.id], d=Math.max(0,Math.floor((now-(c.issuedAt||now))/DAYMS)); add(d>30?"bad":"warn",T(k.st==="part"?"Certificate part paid":"Certificate not paid")+": IPC "+c.no,fmtPair(k.rest)+" · "+T("issued")+" "+fmtDate(c.issuedAt)+" ("+(d?d+" "+T(d===1?"day":"days"):T("Today"))+")",{tab:"site",cert:c.id}); });
    const dr=certs.find(c=>c.status==="draft"&&c.createdAt&&now-c.createdAt>21*DAYMS); if(dr) add("info",T("Draft certificate not issued")+": IPC "+dr.no,T("Started")+" "+fmtDate(dr.createdAt),{tab:"site",cert:dr.id}); } }catch(e){}
  // variation orders waiting for approval
  try{ const pend=variations.filter(v=>voSt(v)==="pending"); if(pend.length) add("info",T("Variation orders waiting for approval")+": "+pend.length,pend.slice(0,3).map(v=>"VO "+v.no+" "+v.title).join(" · "),{tab:"site"}); }catch(e){}
//@}
  // unpriced items in the bill
//@{full
  try{ if(money){ const z=items.filter(li=>!num(li.unitCost)&&!num(li.labourRate)); if(z.length) add("info",T("Items without a price")+": "+z.length,T("They count as zero in the bill and tender."),{tab:"boq"}); } }catch(e){}
//@}
//@{boq
  try{ const z=items.filter(li=>!num(li.unitCost)&&!num(li.labourRate)); if(z.length) add("info",T("Items without a price")+": "+z.length,T("They count as zero in the bill and tender."),{tab:"boq"}); }catch(e){}
//@}
  const o={bad:0,warn:1,info:2}; return A.sort((a,b)=>o[a.lvl]-o[b.lvl]);
}
let bellT=0;
function updBell(){ clearTimeout(bellT); bellT=setTimeout(paintBell,120); }
function paintBell(){
  const b=document.getElementById("bellBtn"); if(!b) return; const show=!!P&&view==="project"&&!sharedMode&&!adminViewing
//@{full
    &&!noAcc
//@}
    ; b.hidden=!show; if(!show){ closeAlerts(); return; }
  const A=computeAlerts(); const n=A.filter(a=>a.lvl!=="info").length; const bad=A.some(a=>a.lvl==="bad");
  const c=b.querySelector(".bell-n"); c.textContent=n>99?"99+":String(n); c.hidden=!n; b.classList.toggle("bad",bad); b.classList.toggle("warn",!bad&&n>0);
  b.setAttribute("aria-label",T("Alerts")+(n?" ("+n+")":"")); b.title=T("Alerts");
  if(n>alertsSeen){ b.classList.remove("ring-it"); void b.offsetWidth; b.classList.add("ring-it"); } alertsSeen=n;
  if(document.getElementById("alMenu")) fillAlerts(document.getElementById("alMenu"),A);
}
function closeAlerts(){ const m=document.getElementById("alMenu"); if(!m) return; m.classList.add("out"); setTimeout(()=>m.remove(),160); const b=document.getElementById("bellBtn"); if(b) b.setAttribute("aria-expanded","false"); }
function fillAlerts(m,A){
  const ic={bad:"<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round'><path d='M12 3l9.5 17h-19z'/><path d='M12 10v4M12 17.5v.01'/></svg>",warn:"<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round'><circle cx='12' cy='12' r='9'/><path d='M12 7v6M12 16.5v.01'/></svg>",info:"<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round'><circle cx='12' cy='12' r='9'/><path d='M12 11v6M12 7.5v.01'/></svg>"};
  A=A.filter(a=>a.note).concat(A.filter(a=>!a.note));   // what is told only once stands first
  const n=A.filter(a=>a.lvl!=="info").length;
  m.innerHTML="<div class='al-h'><b>"+h(T("Needs attention"))+"</b>"+(n?"<span class='chip "+(A.some(a=>a.lvl==="bad")?"bad":"warn")+" num'>"+n+"</span>":"")+"</div>"+
//@{full
    (alertsLoading?"<div class='al-load'><div class='spinner'></div> "+h(T("Checking site data…"))+"</div>":"")+
//@}
//@{boq
    
//@}
    (A.length?"<div class='al-list'>"+A.map((a,i)=>"<button role='menuitem' class='al-i "+a.lvl+"' data-al='"+i+"'><span class='al-ic'>"+ic[a.lvl]+"</span><span class='al-tx'><b>"+h(a.t)+"</b><span>"+h(a.d)+"</span></span></button>").join("")+"</div>"
//@{full
      :"<div class='al-ok'><svg width='34' height='34' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='9'/><path d='M8 12.5l2.7 2.7L16.5 9.5'/></svg><b>"+h(T("All clear"))+"</b><span>"+h(T("No late tasks, budget overruns, low stock or unpaid certificates."))+"</span></div>")+
//@}
//@{boq
      :"<div class='al-ok'><svg width='34' height='34' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='9'/><path d='M8 12.5l2.7 2.7L16.5 9.5'/></svg><b>"+h(T("All clear"))+"</b></div>")+
//@}
    "<p class='al-f'>"+h(T("Checked automatically while you work."))+"</p>";
  m._alerts=A;
}
function openAlerts(btn){
  if(document.getElementById("alMenu")){ closeAlerts(); return; } closeAccountMenu(); startAlertLoad();
  const m=document.createElement("div"); m.id="alMenu"; m.className="acc-menu al-menu"; m.setAttribute("role","menu"); fillAlerts(m,computeAlerts()); document.body.appendChild(m);
  const r=btn.getBoundingClientRect(); const rtl=document.documentElement.dir==="rtl"; m.style.top=(r.bottom+8)+"px";
  if(rtl) m.style.left=Math.max(8,r.left)+"px"; else m.style.right=Math.max(8,innerWidth-r.right)+"px";
  { const mb=m.getBoundingClientRect(); if(mb.right>innerWidth-8){ m.style.right="8px"; m.style.left="auto"; } if(mb.left<8){ m.style.left="8px"; m.style.right="auto"; } }
  btn.setAttribute("aria-expanded","true"); const f=m.querySelector("button"); if(f) f.focus();
  m.addEventListener("click",e=>{ const it=e.target.closest("[data-al]"); if(!it) return; const a=(m._alerts||[])[+it.dataset.al]; closeAlerts(); if(!a||!a.go) return;
//@{full
    tab=a.go.tab; if(a.go.sc) scView=a.go.sc; if(a.go.cv) cashView=a.go.cv; if(a.go.cert) certSel=a.go.cert; render(); window.scrollTo({top:0,behavior:"smooth"}); });
//@}
//@{boq
    tab=a.go.tab; render(); window.scrollTo({top:0,behavior:"smooth"}); });
//@}
  m.addEventListener("keydown",e=>{ const its=[...m.querySelectorAll("button")]; const i=its.indexOf(document.activeElement);
    if(e.key==="ArrowDown"&&its.length){ e.preventDefault(); its[(i+1)%its.length].focus(); } else if(e.key==="ArrowUp"&&its.length){ e.preventDefault(); its[(i+its.length-1)%its.length].focus(); } else if(e.key==="Escape"){ closeAlerts(); btn.focus(); } });
  setTimeout(()=>{ const away=e=>{ if(!m.isConnected){ document.removeEventListener("pointerdown",away,true); return; } if(!m.contains(e.target)&&!e.target.closest("#bellBtn")){ closeAlerts(); document.removeEventListener("pointerdown",away,true); } }; document.addEventListener("pointerdown",away,true); },0);
}
window.addEventListener("resize",()=>closeAlerts());

/* ---------------- wiring ---------------- */
{ const _lp=loadProfile; loadProfile=async function(){ if(db&&!db.__undoWrap) db=wrapDb(db); await _lp(); await loadBrand(); }; }
{ const _g=guard; guard=async function(fn){ ugBegin(); try{ return await _g(fn); } finally{ ugEnd(); } }; }
{ const _op=openProject; openProject=async function(id){ if(!P||P.id!==id) ugForget(); alertsSeen=0; alertsLoading=false; const r=await _op(id); if(P&&view==="project") startAlertLoad(); return r; }; }
{ const _r=render; render=function(){ _r(); const tb=document.getElementById("tbActions"); if(tb && (view==="project"||view==="sitemode") && undoAllowed()) tb.insertAdjacentHTML("afterbegin",undoBtns()); if(view!=="project"&&view!=="sitemode"){ UNDO.length=0; REDO.length=0; } updBell(); }; }
Object.assign(ACT,{
  undo:()=>doUndo(false), redo:()=>doUndo(true),
  alerts:(d,el)=>openAlerts(el||document.getElementById("bellBtn")),
  brand:()=>editBrand(), backup:()=>backupProject(), restoreBackup:()=>pickBackup(),
  waBoq:()=>waModal(T("Send bill summary"),boqWaText()),
//@{full
  waCert:d=>{ const c=certs.find(x=>x.id===d.id); if(conBad()||payBad()) return toast(T(conBad()?CON_BAD:PAY_BAD)); if(c) waModal("IPC "+c.no,certWaText(c)); },
//@}
//@{full
  printCert:d=>printCert(d.id), certPaid:d=>certPaid(d.id)
//@}
});
RO_ACTS.add("alerts");
//@{full
RO_ACTS.add("printCert");
//@}
