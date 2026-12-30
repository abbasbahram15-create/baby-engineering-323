/* ============================================================
   v3.2 — IMPORT FROM REVIT (IFC). Building & rooms → Import from Revit (IFC). The file is read in the background (a Worker
   running the app's own IFC reader, so the page keeps working); a preview lists each level's rooms, walls, doors and
   windows and everything that is not imported; Import makes a floor per level with its walls (fitted to Revit's rooms:
   room separation lines, walls that are not room-bounding), doors and windows, and the rooms on it (number + name).
   Nothing is saved before Import; one Undo takes the whole import back.
   ============================================================ */
// read an IFC text in a Worker built from the reader's own code; where a page may not start one, read it here
function ifcRead(text,onProgress){ return new Promise((res,rej)=>{
  let w=null, url=null;
  // the reader's own copy for the Worker: the page's text block (scrambled on its own in the published build, so it runs by itself)
  const blk=document.getElementById("ifc-core-src"), core=blk&&/ifcCoreFactory/.test(blk.textContent)?blk.textContent:"("+ifcCoreFactory.toString()+")(self)";
  try{ const src=core+";self.onmessage=function(e){try{var r=self.ifcParse(e.data,function(f){self.postMessage({p:f});});self.postMessage({r:r});}catch(x){self.postMessage({err:String((x&&x.message)||x)});}};";
    url=URL.createObjectURL(new Blob([src],{type:"text/javascript"})); w=new Worker(url); }catch(e){ w=null; }
  const here=()=>setTimeout(()=>{ try{ res(ifcParse(text,onProgress)); }catch(e){ rej(e); } },40);
  if(!w){ here(); return; }
  let done=false; const end=()=>{ done=true; try{ w.terminate(); }catch(x){} try{ URL.revokeObjectURL(url); }catch(x){} };
  w.onmessage=e=>{ const d=e.data||{}; if(d.p!=null){ if(onProgress) onProgress(d.p); return; } end(); if(d.err) rej(new Error(d.err)); else res(d.r); };
  w.onerror=e=>{ if(done) return; e.preventDefault&&e.preventDefault(); end(); here(); };
  w.postMessage(text); }); }
// the levels worth importing, and a fingerprint to find identical ones
const ifcLevels=m=>(m&&m.storeys||[]).filter(s=>s.spaces.length||s.walls.length);
const ifcSig=s=>JSON.stringify([s.walls.length,s.openings.length,s.spaces.map(x=>[x.number,x.name,Math.round(x.area*10)]).sort()]);
const ifcRoomName=sp=>(sp.number?sp.number+" ":"")+sp.name;
const IFC_SKIP={"curtain wall":"Curtain wall",wall:"Wall",room:"Room",door:"Door",window:"Window"};
const IFC_WHY={"below the floor (foundation)":"below the floor (foundation)","starts above the floor (header or bulkhead)":"starts above the floor (header or bulkhead)","unknown shape":"shape not understood","in a curtain wall":"in a curtain wall","not in a wall":"not in a wall"};
function ifcPreview(m){
  const lv=m.storeys||[], use=ifcLevels(m);
  let s="<div class='ifc-preview'><p class='small muted'>"+h(m.schema||"IFC")+" · "+h(T("units"))+": "+h(m.unitName||"")+"</p>";
  s+="<div class='tbl-wrap'><table><thead><tr><th>"+h(T("Level"))+"</th><th class='r'>"+h(T("Rooms"))+"</th><th class='r'>"+h(T("Walls"))+"</th><th class='r'>"+h(T("Doors"))+"</th><th class='r'>"+h(T("Windows"))+"</th></tr></thead><tbody>";
  lv.forEach(x=>{ const d=x.openings.filter(o=>o.kind==="door").length, wn=x.openings.filter(o=>o.kind==="window").length, on=use.includes(x);
    s+="<tr class='ifc-lvl"+(on?"":" muted")+"' data-level='"+h(x.name)+"' data-rooms='"+x.spaces.length+"' data-walls='"+x.walls.length+"' data-doors='"+d+"' data-windows='"+wn+"'><td>"+(on?"<label class='chk'><input type='checkbox' data-ifc-lv='"+h(x.name)+"' checked> <b>"+h(x.name)+"</b></label>":"<b>"+h(x.name)+"</b> <span class='small'>("+h(T("nothing to import"))+")</span>")+"</td>"+
      "<td class='r num'>"+x.spaces.length+"</td><td class='r num'>"+x.walls.length+"</td><td class='r num'>"+d+"</td><td class='r num'>"+wn+"</td></tr>"; });
  s+="</tbody></table></div>";
  const sk=[]; lv.forEach(x=>{ const by={}; x.skipped.forEach(k=>{ const key=T(IFC_SKIP[k.kind]||k.kind)+(k.reason?" — "+T(IFC_WHY[k.reason]||k.reason):""); by[key]=(by[key]||0)+1; });
    Object.keys(by).forEach(k=>sk.push(x.name+": "+k+" × "+by[k])); (x.approx||[]).forEach(a=>sk.push(x.name+": "+T("Curved wall, made of straight pieces")+" — "+a.name)); });
  const nl={}; (m.unplaced||[]).forEach(k=>{ const key=T(IFC_SKIP[k.kind]||k.kind); nl[key]=(nl[key]||0)+1; }); Object.keys(nl).forEach(k=>sk.push(T("On no level")+": "+k+" × "+nl[k]));
  s+="<div class='ifc-skipped'><b>"+h(T("Not imported"))+"</b>"+(sk.length?"<ul class='small'>"+sk.map(x=>"<li>"+h(x)+"</li>").join("")+"</ul>":"<p class='small muted'>"+h(T("Nothing — everything on these levels is imported."))+"</p>")+"</div>";
  const zones=[].concat(...use.map(x=>x.zones||[])); if(zones.length) s+="<p class='hint'>"+h(T("Zones found (apartments in Revit): their rooms go on the floor; group them into apartments afterwards."))+" "+h(zones.map(z=>z.name).join(", "))+"</p>";
  const same=use.some((x,i)=>i>0&&ifcSig(use[i-1])===ifcSig(x));
  if(same) s+="<label class='chk'><input type='checkbox' data-ifc-join> "+h(T("Join identical levels into one typical floor"))+"</label>";
  s+="<label class='chk'><input type='checkbox' data-ifc-typ> "+h(T("Add the typical items for each room's type"))+"</label>";
  const sp=[].concat(...use.map(x=>x.spaces.map(r=>({r,l:x}))));
  if(sp.length){ s+="<details class='ifc-rooms'><summary>"+h(T("Rooms and their types"))+" ("+sp.length+")</summary><div class='tbl-wrap'><table><tbody>";
    sp.forEach(({r,l})=>{ const g=guessRoomType(r.name); s+="<tr><td>"+h(l.name)+"</td><td>"+h(ifcRoomName(r))+"</td><td class='r num'>"+fmt(r.area,2)+" m²</td><td><select data-ifc-type='"+h(r.id)+"' aria-label='"+h(T("Room type"))+"'>"+
      Object.keys(ROOM_TYPES).map(k=>"<option value='"+k+"'"+(k===g?" selected":"")+">"+h(T(ROOM_TYPES[k].label))+"</option>").join("")+"</select></td></tr>"; });
    s+="</tbody></table></div></details>"; }
  return s+"</div>"; }
function ifcImportOpen(){
  if(!plCanEdit()) return;
  const body="<p>"+h(T("In Revit: File → Export → IFC. Choose IFC 2x3 or IFC4 and, in the export settings, turn on “Export rooms” (and base quantities). Then choose the .ifc file here. Nothing is saved until you press Import."))+"</p>"+
    "<label class='fld'><span>"+h(T("IFC file"))+"</span><input type='file' accept='.ifc,.IFC' data-ifc></label>"+
    "<div class='ifc-prog' hidden><div class='bar-t'><i style='width:0'></i></div><span class='small muted' role='status'></span></div><div class='ifc-out'></div>";
  const m=modalShell(T("Import from Revit (IFC)"),body,{ok:T("Import"),wide:true}), ok=m.box.querySelector("[data-ok]"), prog=m.box.querySelector(".ifc-prog"), out=m.box.querySelector(".ifc-out");
  let model=null, n=0; ok.disabled=true;
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>{ n++; m.close(); });
  m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape"){ n++; m.close(); } });
  m.box.querySelector("[data-ifc]").onchange=async e=>{ const f=e.target.files&&e.target.files[0]; if(!f) return; const me=++n; model=null; ok.disabled=true; out.innerHTML=""; prog.hidden=false;
    const bar=prog.querySelector("i"), lab=prog.querySelector("span"), setP=x=>{ if(me!==n) return; bar.style.width=Math.round(x*100)+"%"; lab.textContent=T("Reading the model…")+" "+Math.round(x*100)+" %"; };
    setP(0); let r;
    try{ r=await ifcRead(await f.text(),setP); }catch(err){ if(me!==n) return; prog.hidden=true; out.innerHTML="<p class='hint ifc-warn'>"+h(T("Couldn't read this file."))+" "+h(err.message||"")+"</p>"; return; }
    if(me!==n) return; prog.hidden=true; model=r; out.innerHTML=ifcPreview(r);
    if(!ifcLevels(r).length){ out.innerHTML+="<p class='hint ifc-warn'>"+h(T("No rooms or walls were found in this file. In Revit's IFC export settings, turn on “Export rooms”."))+"</p>"; return; }
    ok.disabled=false; };
  ok.onclick=()=>{ if(!model) return; const types={}, skip=new Set([...m.box.querySelectorAll("[data-ifc-lv]")].filter(c=>!c.checked).map(c=>c.dataset.ifcLv));
    if(!ifcLevels(model).some(x=>!skip.has(x.name))){ toast(T("Tick at least one level to import.")); return; } m.box.querySelectorAll("[data-ifc-type]").forEach(s=>{ types[s.dataset.ifcType]=s.value; });
    const join=m.box.querySelector("[data-ifc-join]"), typ=m.box.querySelector("[data-ifc-typ]"), opts={types,skip,join:!!(join&&join.checked),typical:!!(typ&&typ.checked)}, md=model;
    n++; m.close(); guard(async()=>{ await ifcImport(md,opts); }); };
}
// the import: a floor per level (identical levels joined when asked), its walls, doors and windows, and its rooms
async function ifcImport(model,opts){ opts=opts||{}; const r4=v=>Math.round(v*1e4)/1e4, groups=[];
  ifcLevels(model).filter(s=>!(opts.skip&&opts.skip.has(s.name))).forEach(s=>{ const g=groups[groups.length-1]; if(opts.join&&g&&ifcSig(g[0])===ifcSig(s)) g.push(s); else groups.push([s]); });
  let first=null, nRooms=0, nLeft=0;
  for(const g of groups){ const s=g[0], name=g.length>1?g[0].name+" – "+g[g.length-1].name:s.name;
    const fit=wcFitRooms(s.walls,s.spaces).walls, orig=new Map(s.walls.map(w=>[w.id,w])), byId=new Map(fit.map(w=>[w.id,w]));
    const walls=fit.map(w=>{ const o={id:w.id,a:w.a.slice(),b:w.b.slice(),t:w.t}; if(w.c) o.c=1; if(w.sep) o.sep=1; if(w.nb) o.nb=1; if(w.h>0) o.h=r4(w.h); if(w.name) o.name=String(w.name).slice(0,120); return o; });
    // doors and windows stay where they were: a wall end moved by the fitting moves the distance along it
    const ops=[]; s.openings.forEach(o=>{ const w=byId.get(o.wall), w0=orig.get(o.wall); if(!w||!w0) return;
      const L0=Math.hypot(w0.b[0]-w0.a[0],w0.b[1]-w0.a[1])||1, c=[w0.a[0]+(w0.b[0]-w0.a[0])/L0*o.s,w0.a[1]+(w0.b[1]-w0.a[1])/L0*o.s];
      const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1, sN=((c[0]-w.a[0])*(w.b[0]-w.a[0])+(c[1]-w.a[1])*(w.b[1]-w.a[1]))/L;
      ops.push({id:o.id,wall:w.id,s:r4(Math.max(0,Math.min(L,sN))),w:r4(o.w),h:r4(o.h),sill:r4(o.sill),kind:o.kind,owner:null}); });
    const fd={name,repeat:g.length,sortOrder:floors.length,createdAt:Date.now(),source:"ifc",plan:{wl:walls,op:ops,v:32}};
    const ref=await pcol("floors").add(fd); floors.push(Object.assign({id:ref.id},fd)); if(!first) first=ref.id;
    const faces=wcFaces(walls), made=[];
    for(const sp of s.spaces){ const pt=wcInsidePoint(sp.outline), f=wcRoomAt(walls,pt,faces), o=f?f.poly:sp.outline, bb=pcBBox(o);
      const per=f?f.perim:o.reduce((a,p,i)=>{ const q=o[(i+1)%o.length]; return a+Math.hypot(q[0]-p[0],q[1]-p[1]); },0);
      const id=await createRoom(pickedType({name:ifcRoomName(sp),number:sp.number||"",type:(opts.types&&opts.types[sp.id])||guessRoomType(sp.name),floorId:ref.id,unitId:null,shape:"polygon",
        floorAreaM2:r4(f?f.area:sp.area),wallPerimeterM:r4(per),lengthM:r4(bb.x1-bb.x0),widthM:r4(bb.y1-bb.y0),wallHeightM:sp.h>=1.8&&sp.h<=12?Math.round(sp.h*100)/100:num(P.wallHeightDefault,2.8),
        polygon:o.map(p=>[pcR2(p[0]),pcR2(p[1])]),openings:[],source:"ifc",ifcAreaM2:r4(sp.area),plan:{x:pcR2(bb.x0),y:pcR2(bb.y0),rot:0,pt}}));
      made.push(id); nRooms++; }
    const sc={kind:"floor",id:ref.id}, data=wlOf(sc); await wlSyncOpenings(sc,data,faces);   // each room's doors and windows, from its walls
    const has=wlListed(data); nLeft+=data.openings.filter(o=>!has.has(o.id)).length;
    if(opts.typical) for(const id of made) await applyTemplate(id,true); }
  try{ await refreshTotals(); }catch(e){}
  if(first) sel={type:"floor",id:first}; render();
  toast(T("Imported")+": "+nRooms+" "+T("rooms")+", "+groups.length+" "+T(groups.length===1?"floor":"floors")+(nLeft?". "+wlN(nLeft,"1 door or window belongs to no room and is not in the bill.","{0} doors or windows belong to no room and are not in the bill."):""),nLeft?8000:undefined);
}
// the button: next to "+ Add floor" (people who may edit the bill only)
{ const _pp=panelProject; panelProject=function(){ const s=_pp.apply(this,arguments); if(!plCanEdit()) return s;
    return s.replace("<button class='btn small' data-act='addFloor'>+ Add floor</button>","<div class='btn-row'><button class='btn small ghost' data-act='ifcImport'>"+h(T("Import from Revit (IFC)"))+"</button><button class='btn small' data-act='addFloor'>+ Add floor</button></div>"); }; }
Object.assign(ACT,{ ifcImport:()=>{ ifcImportOpen(); } });

/* ---------- 3.2.2: nothing typed is lost while the app saves ----------
   · the page is drawn again around the box that is being typed in: the box itself stays (text, cursor, the phone's keyboard), everything else is new
   · while a button is held down the redraw waits, else the click would have nowhere to land
   · changes that came during an action are carried out one after another when it ends, each as a step of its own for Undo */
const boxKey=el=>el.tagName+"|"+el.type+"|"+el.id+"|"+JSON.stringify(el.dataset), boxesOf=(k,root)=>[...root.querySelectorAll(k.slice(0,k.indexOf("|")))].filter(x=>boxKey(x)===k);
{ const _r=render, _g=guard; let last="", press=false, due=false, pT=0;
  const at=()=>[view,P&&P.id,tab,sel&&sel.type,sel&&sel.id].join("|");
  const twin=(el,from,to)=>{ const k=boxKey(el); return boxesOf(k,to)[Math.max(0,boxesOf(k,from).indexOf(el))]; };
  const box=()=>{ const el=document.activeElement; return el&&el.closest("#main")&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)&&!/^(checkbox|radio|file|button)$/.test(el.type)?el:null; }, waits=el=>kept.some(k=>k.el===el);
  const around=el=>{ const main=document.getElementById("main"), fresh=main.cloneNode(false); main.removeAttribute("id"); main.before(fresh);   // drawn into an empty page beside it, then exchanged piece by piece
    try{ _r(); } finally{ const n=twin(el,main,fresh), path=(x,top)=>{ const l=[]; for(;x&&x!==top;x=x.parentNode) l.unshift(x); return l; }, A=path(el,main), B=n?path(n,fresh):[];
      if(A.length===B.length&&A.every((x,i)=>x.tagName===B[i].tagName)){
        if(el.tagName==="SELECT"){ const v=el.value, own=x=>[...x.options].map(o=>o.value).join("|"); if(own(el)!==own(n)) el.replaceChildren(...n.childNodes); el.value=waits(el)?v:n.value; }
        else if(!boxDirty(el)&&!waits(el)){ if(el.value!==n.value) el.value=n.value; el.__was=n.value; }
        A.forEach((a,i)=>{ const b=B[i], kids=[...b.parentNode.childNodes], j=kids.indexOf(b); [...a.parentNode.childNodes].forEach(x=>{ if(x!==a) x.remove(); }); a.before(...kids.slice(0,j)); a.after(...kids.slice(j+1));
          const sync=/^(class|style|hidden|disabled|data-.*)$/; [...a.attributes].forEach(t=>{ if(sync.test(t.name)&&!b.hasAttribute(t.name)) a.removeAttribute(t.name); }); [...b.attributes].forEach(t=>{ if(sync.test(t.name)) a.setAttribute(t.name,t.value); }); }); }
      else if(fresh.firstChild) main.replaceChildren(...fresh.childNodes);
      fresh.remove(); main.id="main"; } };
  render=function(){ const same=at()===last; if(press&&same){ due=true; return; } due=false; const el=same?box():null;
    if(el&&(el.tagName!=="SELECT"||el.__was===undefined||waits(el))) around(el); else _r(); last=at();
    kept.forEach(k=>{ const n=k.el.type!=="file"&&twin(k.el,document,document); if(!n||n===k.el) return; if(k.el.type==="checkbox") n.checked=k.el.checked; else n.value=k.el.value; }); };   // what waits stays on the screen
  const down=()=>{ press=true; clearTimeout(pT); pT=setTimeout(free,10000); }, free=()=>{ if(!press) return; press=false; clearTimeout(pT); pT=setTimeout(()=>{ if(due&&!press) render(); },0); };
  ["pointerdown","mousedown"].forEach(t=>document.addEventListener(t,e=>{ if(e.target.closest&&e.target.closest("#main,#tbActions")) down(); },true));
  ["pointerup","mouseup","pointercancel","dragend"].forEach(t=>document.addEventListener(t,free,true)); window.addEventListener("blur",free);
  document.addEventListener("pointermove",e=>{ if(press&&e.pointerType==="mouse"&&!e.buttons) free(); },true);
  document.addEventListener("keydown",e=>{ if(e.key==="Tab"&&box()){ down(); setTimeout(free,0); } },true);   // the next box first, then the page
  document.addEventListener("change",e=>{ if(e.target.tagName==="SELECT"||/^(checkbox|radio|file)$/.test(e.target.type)){ press=false; clearTimeout(pT); pT=setTimeout(()=>{ if(due&&!press&&!busy) render(); },0); } },true);
  guard=async function(fn){ const r=await _g(fn); if(busy) return r; if(due&&!press) render();
    while(kept.length&&!busy){ const k=kept.shift(); await _g(async()=>{ try{ if(keptAt()!==k.place) throw new Error("the page was left"); await k.fn(k.el); }catch(e){ if(!e.__op) e.__op="write"; throw e; } finally{ keptDone(k); } }); }   // its record is gone: "Not saved", in sight
    return r; }; }

/* ---------- 3.2.2: what waits for its turn is on the device too ----------
   A value typed while another save runs is noted as babyK_<person>|<time>.<n>.<page>: place, box, new and former value. The note goes when the change was carried out.
   Notes of a page that was closed (or thrown away by the phone) are carried out when that project or site is opened again; what was changed since is asked about. */
const KEPT_PAGE=oqId().slice(1,9), KEPT_VIEW=new Set(["boqScope","boqGroup","rateSearch","cmpA","cmpB","wiFrom","wiTo","wiMat","wiLab","rfqPick","admFbSt","admNote","coCur","plWkSel","cashDir","cashMonth","wkAttDate","docQ","payOt","payDed"]); let keptN=0, keptT=0, keptOn=false;
const keptSame=(a,b)=>String(a)===String(b)||String(a).trim()!==""&&String(b).trim()!==""&&+a===+b, keptVal=el=>el.type==="checkbox"?el.checked:el.value;
// where the box stands, and the way back to it
//@{full
const keptMore=()=>({scView,certSel,smRoom,wt:wk&&wk.tab}), keptBack=s=>{ scView=s.scView; certSel=s.certSel; smRoom=s.smRoom; if(view==="worker"&&wk) wk.tab=s.wt; else view=s.view; };
//@}
//@{boq
const keptMore=()=>({}), keptBack=()=>{};
//@}
const keptSpot=()=>Object.assign({view,sel:Object.assign({},sel),boqScope,tab},keptMore());
function keptGo(s){ boqScope=s.boqScope; const L={room:rooms,unit:units,floor:floors}[s.sel.type]; sel=L&&!L.some(x=>x.id===s.sel.id)?{type:"project",id:null}:s.sel; keptBack(s); tab=s.tab; render(); }
function keptNote(k){ const el=k.el; if(!uid||!openPlace()||el.type==="file"||KEPT_VIEW.has(el.dataset.chg)) return k; const key=boxKey(el), o={place:k.place,spot:keptSpot(),key,n:Math.max(0,boxesOf(key,document).indexOf(el)),v:keptVal(el),was:el.__from,t:Date.now()};
  k.id="babyK_"+uid+"|"+String(o.t).padStart(14,"0")+"."+String(++keptN).padStart(5,"0")+"."+KEPT_PAGE; try{ localStorage.setItem(k.id,JSON.stringify(o)); }catch(e){ k.id=null; } return k; }
function keptDone(k){ if(k.id) try{ localStorage.removeItem(k.id); }catch(e){} }
const keptAll=()=>{ const out=[]; try{ for(let i=0;i<localStorage.length;i++){ const n=localStorage.key(i); if(uid&&n&&n.indexOf("babyK_"+uid+"|")===0){ const o=JSON.parse(localStorage.getItem(n)||"null"); if(o) out.push(Object.assign(o,{id:n})); } } }catch(e){} return out.sort((a,b)=>a.id<b.id?-1:1); };
// a page that says goodbye marks its notes; one that was thrown away without a word is believed gone after a minute
const keptMark=left=>keptAll().forEach(o=>{ if(!o.id.endsWith("."+KEPT_PAGE)) return; const id=o.id; delete o.id; if(left) o.left=1; else delete o.left; try{ localStorage.setItem(id,JSON.stringify(o)); }catch(e){} });
window.addEventListener("pagehide",()=>keptMark(true)); window.addEventListener("pageshow",e=>{ if(e.persisted) keptMark(false); });
function keptLook(ms){ clearTimeout(keptT); keptT=setTimeout(keptRun,ms); }
async function keptRun(){ const at=openPlace(), place=keptAt(), L=at&&!convHalf()?keptAll().filter(o=>o.place.split("|")[0]===at&&!o.id.endsWith("."+KEPT_PAGE)):[]; if(!L.length||keptOn) return;
  const o=L.find(o=>o.left||Math.abs(Date.now()-o.t)>60000); if(!o) return keptLook(5000); if(busy||boxTyping()||document.querySelector(".modal-ov")) return keptLook(500);
  keptOn=true; try{ keptGo(o.spot); let el=null; for(let i=0;i<50&&!el;i++){ el=boxesOf(o.key,document.getElementById("main"))[o.n]; if(!el||el.disabled){ el=null; await new Promise(r=>setTimeout(r,200)); } if(keptAt()!==place) return; }
    while(busy) await new Promise(r=>setTimeout(r,200)); el=boxesOf(o.key,document.getElementById("main"))[o.n]; const said=x=>"<b class='notr' dir='auto'>"+h(x===true?"✓":x===false?"—":String(x))+"</b>", done=()=>keptDone(o), fn=el&&!el.disabled&&o.place===place&&CHG[el.dataset.chg];   // typed in currencies the project no longer has: he is told, nothing is stored
    if(!fn){ await infoBox(T("Not saved"),"<p>"+h(T("Something you typed just before the page was closed could not be put back. Please enter it again:"))+"</p><p>"+said(o.v)+"</p>"); done(); return; }
    const now=keptVal(el); if(keptSame(now,o.v)){ done(); return; }
    if(!keptSame(now,o.was)&&await openModal({title:T("This was changed later. Replace it?"),message:"<p>"+h(T("Your entry"))+": "+said(o.v)+"</p><p>"+h(T("Saved now"))+": "+said(now)+"</p>",ok:T("Replace it"),cancel:T("Keep what is saved")})===null){ done(); return; }
    let ok=false; await guard(async()=>{ el=boxesOf(o.key,document.getElementById("main"))[o.n]||el; if(el.type==="checkbox") el.checked=o.v; else el.value=o.v; el.__was=el.value; try{ await fn(el); ok=true; }finally{ done(); } }); if(ok) toast(T("What you typed just before the page was closed was put back."));
  }finally{ keptOn=false; keptLook(300); } }
// what waits to be sent belongs to the project that is left: it goes first, while its lists still stand. From then on late answers for it are dropped (visit in app.js)
{ const _op=openProject; openProject=async function(id){ if(P&&P.id!==id) await sendWaiting(); visit++; const r=await _op.apply(this,arguments); keptLook(400); return r; }; }
//@{full
{ const _ow=openWorker; openWorker=async function(){ const r=await _ow.apply(this,arguments); keptLook(400); return r; }; }
//@}

/* ---------- 3.2.2: a link opened without signal ----------
   A card with "Try again" in place of a turning wheel; as soon as the signal is back the same link is opened by itself. */
let linkGo=null;
const linkCard=()=>document.querySelector("#main [data-act=linkAgain]"), viaLink=fn=>async function(){ const a=arguments, go=()=>fromLink(a), fromLink=async a=>{ linkGo=null; try{ return await fn.apply(null,a); }catch(e){ if(rlReading||saveErr(e)!=="net"||view==="worker"&&wk&&wk.key===a[0]) throw e;
    linkGo=go; document.getElementById("main").innerHTML="<div class='empty-card'><h3>No connection</h3><p>This could not be opened. Try again when the signal returns.</p><button class='btn' data-act='linkAgain'>Try again</button></div>"; throw e; } }; return fromLink(a); };
openShared=viaLink(openShared);
//@{full
joinTeam=viaLink(joinTeam); openWorker=viaLink(openWorker); openClient=viaLink(openClient);
//@}
Object.assign(ACT,{linkAgain:()=>linkGo&&linkGo()}); RO_ACTS.add("linkAgain");
window.addEventListener("online",()=>setTimeout(()=>{ if(linkGo&&linkCard()&&!busy) guard(linkGo); },300));
