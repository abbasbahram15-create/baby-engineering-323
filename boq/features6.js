/* ============================================================
   v23 — "Other — type your own material", with its dimensions.
   The app measures it from the room like the built-in materials
   and works out what to order (pieces, bags, cans, blocks…).
   ============================================================ */
const CUST_BASES_ROOM=[["floor_area","Floor area"],["wall_net","Walls, minus doors and windows"],["wall_partial","Walls up to a height"],["ceiling_area","Ceiling area"],["skirting","Along the walls, minus doors"],["perimeter","Room perimeter"],["doors_count","One per door"],["window_area","Window area"],["per_area","One for every … m² of floor"],["count","A fixed number"],["len","A length I type"],["len_h","Length × height I type"],["manual","I'll type the quantity"]];
const CUST_BASES_GEN=[["level_area","Floor area of the rooms covered"],["level_area_thk","Area × thickness (volume)"],["count","A fixed number"],["len","A length I type"],["len_h","Length × height I type"],["manual","I'll type the quantity"]];
const CUST_UNIT={floor_area:"m2",wall_net:"m2",wall_partial:"m2",ceiling_area:"m2",skirting:"mL",perimeter:"mL",doors_count:"No.",window_area:"m2",per_area:"No.",count:"No.",len:"mL",len_h:"m2",level_area:"m2",level_area_thk:"m3"};
const CUST_KINDS=[["none","Just the quantity"],["piece","Tiles, boards or panels (size)"],["length","Pieces of a fixed length"],["coat","Paint / coating (coverage)"],["block","Blocks or bricks for walls"],["thick","Laid to a thickness (plaster, screed, fill)"]];
const fD=v=>String(r2(num(v)));
const CUST_SF={floor:["floor_area","piece"],wall:["wall_net","piece"],ceiling:["ceiling_area","piece"],openings:["doors_count","none"],mep:["count","none"],joinery:["len","none"],structure:["level_area_thk","thick"],masonry:["len_h","block"],site:["manual","none"],roof:["level_area","piece"],services:["manual","length"],facade:["manual","piece"],external:["manual","piece"],prelims:["manual","none"]};
function custDefaults(gen,sf){ const d=CUST_SF[sf]||[gen?"level_area":"floor_area","piece"]; return {basis:d[0],kind:d[1],w:60,l:60,adh:true,pl:3,cmode:"cover",rate:10,coats:2,pack:0,pu:"L",bl:40,bh:20,j:10,mor:0.012,ratio:4,thk:20,mix:"mortar",grade:"C25/30",kgm3:950,bag:25,xn:"",xr:0,xu:"kg",xp:0,h:2.4,per:5,count:1,len:3,hh:"",vthk:200,waste:5}; }
function custUnit(c,typed){ return c.basis==="manual"?(typed||"-"):CUST_UNIT[c.basis]||"-"; }
function custOpts(c){ const o={waste:num(c.waste,0),cm:Object.assign({},c)}; if(c.basis==="wall_partial") o.h=num(c.h,2.4); if(c.basis==="per_area") o.per=num(c.per,5); if(c.basis==="count") o.count=num(c.count,1); if(c.basis==="len"||c.basis==="len_h") o.len=num(c.len,0); if(c.basis==="len_h") o.hh=c.hh; if(c.basis==="level_area_thk") o.thk=num(c.vthk,200); return o; }
function customBd(q,cm,name,unit){
  cm=cm||{}; const nm=name||T("Custom item"); const out=[]; const area=/^m2$/.test(unit), lin=/^(mL|m)$/.test(unit);
  switch(cm.kind){
    case "piece":{ const a=num(cm.w)*num(cm.l)/10000; if(a>0&&area) out.push([nm+" ("+fD(cm.w)+"x"+fD(cm.l)+" cm)","pcs",Math.ceil(q/a-1e-9)]); else out.push([nm,unit,q]);
      if(cm.adh&&area) out.push(["Tile adhesive ("+C("adh_bag")+" kg bag)","bag",q*C("tile_adh")/C("adh_bag")],["Tile grout","kg",q*C("grout")]); break; }
    case "length":{ const L=num(cm.pl); out.push(L>0&&lin?[nm+" ("+fD(L)+" m)","pcs",Math.ceil(q/L-1e-9)]:[nm,unit,q]); break; }
    case "coat":{ const coats=Math.max(1,num(cm.coats,1)); const r=num(cm.rate); const tot=cm.cmode==="use"?q*r*coats:(r>0?q*coats/r:0); const pu=cm.pu||"L";
      out.push(num(cm.pack)>0?[nm+" ("+fD(cm.pack)+" "+pu+")","pack",Math.ceil(tot/num(cm.pack)-1e-9)]:[nm,pu,tot]); break; }
    case "block":{ const L=num(cm.bl,40), H=num(cm.bh,20), j=num(cm.j,10)/10; const per=(L+j)>0&&(H+j)>0?1/(((L+j)/100)*((H+j)/100)):0;
      out.push([nm+" ("+fD(L)+"x"+fD(H)+" cm)","pcs",Math.ceil(q*per-1e-9)]); if(num(cm.mor)>0) mortarMix(q*num(cm.mor),num(cm.ratio,4)).forEach(x=>out.push(x)); break; }
    case "thick":{ const vol=unit==="m3"?q:q*num(cm.thk)/1000;
      if(cm.mix==="mortar") mortarMix(vol,num(cm.ratio,4)).forEach(x=>out.push(x));
      else if(cm.mix==="concrete") BD.concrete(vol,{grade:cm.grade}).forEach(x=>out.push(x));
      else if(num(cm.kgm3)>0&&num(cm.bag)>0) out.push([nm+" ("+fD(cm.bag)+" kg bag)","bag",vol*num(cm.kgm3)/num(cm.bag)]);
      else out.push([nm,"m3",vol]); break; }
    default: out.push([nm,unit,q]);
  }
  if(String(cm.xn||"").trim()&&num(cm.xr)>0){ const t=q*num(cm.xr); out.push(num(cm.xp)>0?[cm.xn.trim()+" ("+fD(cm.xp)+" "+(cm.xu||"")+")","pack",Math.ceil(t/num(cm.xp)-1e-9)]:[cm.xn.trim(),cm.xu||"-",t]); }
  return out;
}
{ const _lb=liBreakdown; liBreakdown=function(li,q){ if(li&&li.itemId==="custom"&&li.opts&&li.opts.cm){ try{ return customBd(q==null?liGross(li):q,li.opts.cm,li.item,li.unit); }catch(e){ return []; } } return _lb(li,q); }; }

/* ---- my materials: custom materials saved for reuse in any project ---- */
let myMats=[];
let myMatsOf=null;   // whose list was read: a list that could not be read is not an empty one
async function loadMyMats(){ if(myMatsOf!==uid){ myMats=[]; myMatsOf=null; } if(!db||!uid) return; try{ const s=await db.doc("u/"+uid+"/s/mymats").get(); if(s.queueOnly&&!s.exists) throw noAnswer(); myMats=s.exists&&Array.isArray(s.data().list)?s.data().list:[]; myMatsOf=uid; }catch(e){} }
async function saveMyMat(m){ if(myMatsOf!==uid) await loadMyMats(); if(myMatsOf!==uid) throw Object.assign(noAnswer(),{__op:"write"}); const l=myMats.filter(x=>!(x.name.toLowerCase()===m.name.toLowerCase()&&x.surface===m.surface)); l.push(m); myMats=l.slice(-200); await db.doc("u/"+uid+"/s/mymats").set({list:myMats,updatedAt:Date.now()}); }
{ const _ll=loadLibrary; loadLibrary=async function(){ await Promise.all([_ll(),loadMyMats()]); }; }

function custHtml(c,gen){
  const bases=gen?CUST_BASES_GEN:CUST_BASES_ROOM; const sel=(k,list,v)=>"<select data-c='"+k+"'>"+list.map(o=>"<option value='"+o[0]+"'"+(String(o[0])===String(v)?" selected":"")+">"+h(T(o[1]))+"</option>").join("")+"</select>";
  const n=(k,l,step,w)=>"<label class='fld "+(w||"w-sm")+"'><span>"+h(T(l))+"</span><input data-c='"+k+"' type='number' step='"+(step||"any")+"' min='0' value='"+h(c[k])+"'></label>";
  const t=(k,l,ph,w)=>"<label class='fld "+(w||"")+"'><span>"+h(T(l))+"</span><input data-c='"+k+"' value='"+h(c[k]||"")+"' placeholder='"+h(ph?T(ph):"")+"'></label>";
  let s="<div class='cu'><div class='cu-step'><b>1</b><span>"+h(T("How is it measured?"))+"</span></div><div class='row-fields'><label class='fld'><span>"+h(T("Measure by"))+"</span>"+sel("basis",bases,c.basis)+"</label>";
  if(c.basis==="wall_partial") s+=n("h","Up to height (m)");
  if(c.basis==="per_area") s+=n("per","One for every … m² of floor");
  if(c.basis==="count") s+=n("count","Number");
  if(c.basis==="len"||c.basis==="len_h") s+=n("len","Length (m)");
  if(c.basis==="len_h") s+="<label class='fld w-sm'><span>"+h(T("Height (m) — blank uses room height"))+"</span><input data-c='hh' value='"+h(c.hh)+"'></label>";
  if(c.basis==="level_area_thk") s+=n("vthk","Thickness (mm)");
  s+=n("waste","Wastage %","0.5","w-xs")+"</div>";
  s+="<div class='cu-step'><b>2</b><span>"+h(T("How does it come? (its dimensions)"))+"</span></div><div class='row-fields'><label class='fld'><span>"+h(T("Comes as"))+"</span>"+sel("kind",CUST_KINDS,c.kind)+"</label>";
  if(c.kind==="piece") s+=n("w","Width (cm)")+n("l","Length (cm)")+"<label class='chk'><input type='checkbox' data-c='adh'"+(c.adh?" checked":"")+"> "+h(T("Add tile adhesive and grout"))+"</label>";
  if(c.kind==="length") s+=n("pl","Length of one piece (m)");
  if(c.kind==="coat") s+="<label class='fld'><span>"+h(T("Coverage"))+"</span>"+sel("cmode",[["cover","One unit covers … m²"],["use","Uses … per m²"]],c.cmode)+"</label>"+n("rate",c.cmode==="use"?"Amount per m²":"m² per litre / kg")+n("coats","Coats","1")+n("pack","Can / bag size (0 = none)")+"<label class='fld w-xs'><span>"+h(T("Unit"))+"</span>"+sel("pu",[["L","L"],["kg","kg"]],c.pu)+"</label>";
  if(c.kind==="block") s+=n("bl","Block length (cm)")+n("bh","Block height (cm)")+n("j","Joint (mm)")+n("mor","Mortar per m² of wall (m³)")+n("ratio","Mortar mix 1 : …");
  if(c.kind==="thick"){ if(c.basis!=="level_area_thk") s+=n("thk","Thickness (mm)"); s+="<label class='fld'><span>"+h(T("Made of"))+"</span>"+sel("mix",[["mortar","Cement-sand mortar"],["concrete","Concrete"],["bags","A material sold in bags"]],c.mix)+"</label>";
    if(c.mix==="mortar") s+=n("ratio","Mortar mix 1 : …"); if(c.mix==="concrete") s+="<label class='fld w-sm'><span>"+h(T("Concrete grade"))+"</span>"+sel("grade",OPT_DEFS.grade.options.map(x=>[x,x]),c.grade)+"</label>"; if(c.mix==="bags") s+=n("kgm3","kg per m³")+n("bag","Bag size (kg)"); }
  s+="</div><details class='cu-x'"+(String(c.xn||"").trim()?" open":"")+"><summary>"+h(T("Also needs another material (optional)"))+"</summary><div class='row-fields'>"+t("xn","Material","e.g. Tile adhesive","grow")+n("xr","Amount per unit")+"<label class='fld w-xs'><span>"+h(T("Unit"))+"</span><input data-c='xu' value='"+h(c.xu||"")+"'></label>"+n("xp","Pack size (0 = none)")+"</div></details></div>";
  return s;
}

/* the material window — same as before, plus "Other" with dimensions and My materials */
materialModal=function(cfg){
  const editing = cfg.edit || null;
  const isGeneral = cfg.mode==="general" || (editing && !editing.roomId);
  const surfaces = isGeneral ? GEN_SURFACES : ROOM_SURFACES;
  let surface = editing ? (editing.surface||surfaces[0]) : (cfg.surface||surfaces[0]);
  if(surfaces.indexOf(surface)<0) surface = surfaces[0];
  let itemId = editing ? (editing.itemId||"custom") : null;
  let opts = editing ? Object.assign({},editing.opts||{}) : {};
  let cust = Object.assign(custDefaults(isGeneral,surface), editing&&editing.itemId==="custom"?Object.assign({},(editing.opts||{}).cm||{kind:"none"},{basis:editing.basis||"manual",waste:num((editing.opts||{}).waste,0)}):{});
  let checked = new Set(cfg.roomIds||[]);
  const scopeRooms = cfg.scopeRooms || rooms;
  const isCust=()=>itemId==="custom"||/^my:/.test(itemId||"");

  const body="<div class='surf-pick' role='radiogroup' aria-label='Surface'>"+surfaces.map(sf=>"<button type='button' class='sp"+(sf===surface?" on":"")+"' data-sf='"+sf+"'"+(editing?" disabled":"")+">"+h(SURF[sf].label)+"</button>").join("")+"</div>"+
    "<label class='fld'><span>Material / item</span><select id='mItem'></select></label>"+
    "<div id='mCustom' class='row-fields' hidden><label class='fld grow'><span>"+h(T("Material name"))+"</span><input id='mCName' placeholder='"+h(T("Type the material, e.g. Kashi Karbala 45x45"))+"'></label><label class='fld w-sm' id='mCUnitW'><span>Unit</span><input id='mCUnit' value='m2'></label></div>"+
    "<div id='mOpts' class='row-fields'></div>"+
    "<div class='qty-box'><div id='mAuto'></div><label class='chk'><input type='checkbox' id='mManual'> Enter quantity myself</label><label class='fld w-sm' id='mQtyWrap' hidden><span>Quantity</span><input id='mQty' type='number' step='0.01'></label></div>"+
    "<div class='row-fields'><label class='fld'><span>Material rate (per unit)</span><span class='cur-pair'><input id='mRate' type='number' step='0.01' min='0'>"+curSel('mCur')+"</span></label><label class='fld'><span>Labour rate (per unit)</span><span class='cur-pair'><input id='mLab' type='number' step='0.01' min='0'>"+curSel('mLabCur')+"</span></label><label class='chk grow' id='mSaveRateW'><input type='checkbox' id='mSaveRate'> Save both rates to my library</label><label class='chk grow' id='mSaveMyW' hidden><input type='checkbox' id='mSaveMy' checked> "+h(T("Save to My materials (use it again in any project)"))+"</label></div><div class='lib-hint' id='mLibHint' hidden></div>"+
    "<label class='fld'><span>Notes (optional)</span><input id='mNotes' placeholder='brand, colour, spec…'></label>"+
    "<div id='mBd' class='bd-box'></div>"+
    (cfg.mode==="room"||cfg.mode==="bulk" ? "<details class='apply'"+(cfg.mode==="bulk"?" open":"")+"><summary>Apply to rooms <b id='mCount'></b></summary><div class='btn-row'><button type='button' class='btn small ghost' data-q='same-unit'>This apartment</button><button type='button' class='btn small ghost' data-q='same-floor'>This floor</button><button type='button' class='btn small ghost' data-q='same-type'>Same room type</button><button type='button' class='btn small ghost' data-q='all'>All</button><button type='button' class='btn small ghost' data-q='none'>None</button></div><div class='room-checks' id='mRooms'></div></details>" : "");
  const title = editing ? "Edit item" : cfg.mode==="general" ? "Add item — "+cfg.label : cfg.mode==="bulk" ? "Add a material to several rooms" : "Add material — "+cfg.label;
  const m=modalShell(title, body, {ok: editing?"Save changes":"Add", wide:true});
  const $=s=>m.box.querySelector(s);

  function previewRoom(){ if(cfg.roomId) return R(cfg.roomId); const first=[...checked][0]; return first?R(first):null; }
  function curItem(){ return isCust() ? null : CAT_BY_ID[itemId]; }
  function cName(){ return $("#mCName").value.trim(); }
  function cUnit(){ return custUnit(cust,$("#mCUnit").value.trim()); }
  function fillItems(){
    const list=CATALOG.filter(c=>c.surface===surface); const mine=myMats.filter(x=>x.surface===surface);
    const trades=[...new Set(list.map(c=>c.trade))];
    let s="<option value='custom'>✎ "+h(T("Other — type your own material"))+"…</option>";
    if(mine.length) s+="<optgroup label='"+h(T("My materials"))+"'>"+mine.map(x=>"<option value='my:"+h(x.id)+"'>★ "+h(x.name)+" ("+h(x.unit)+")</option>").join("")+"</optgroup>";
    s+=trades.map(t=>"<optgroup label='"+h(t)+"'>"+list.filter(c=>c.trade===t).map(c=>"<option value='"+c.id+"'>"+h(c.name)+" ("+h(c.unit)+")</option>").join("")+"</optgroup>").join("");
    $("#mItem").innerHTML=s;
    if(!itemId || (!isCust() && (!CAT_BY_ID[itemId] || CAT_BY_ID[itemId].surface!==surface)) || (/^my:/.test(itemId)&&!mine.some(x=>"my:"+x.id===itemId))) itemId=list[0]?list[0].id:"custom";
    $("#mItem").value=itemId;
  }
  function bindCust(){
    $("#mOpts").querySelectorAll("[data-c]").forEach(el=>{ const k=el.dataset.c;
      const ev=el.tagName==="SELECT"||el.type==="checkbox"?"change":"input";
      el.addEventListener(ev,()=>{ cust[k]=el.type==="checkbox"?el.checked:(el.type==="number"?num(el.value):el.value);
        if(k==="basis"){ const u=CUST_UNIT[cust.basis]; if(u==="mL"&&cust.kind==="piece") cust.kind="length"; if(u==="No.") cust.kind="none"; if(u==="m2"&&(cust.kind==="length"||cust.kind==="none")) cust.kind="piece"; if(cust.basis==="level_area_thk") cust.kind="thick"; }
        if(el.tagName==="SELECT"||el.type==="checkbox") fillOpts(true); else refresh(); }); });
  }
  function fillOpts(keepRate){
    const it=curItem();
    $("#mCustom").hidden = !!it; $("#mSaveRateW").hidden=!it; $("#mSaveMyW").hidden=!!it||!!editing;
    if(!it){
      $("#mOpts").innerHTML=custHtml(cust,isGeneral); bindCust();
      $("#mCUnitW").hidden=cust.basis!=="manual";
      const man=cust.basis==="manual"; $("#mManual").disabled=man; if(man) $("#mManual").checked=true; else if(!editing&&!$("#mManual").dataset.touched) $("#mManual").checked=false;
    } else {
      $("#mManual").disabled = it.basis==="manual";
      if(it.basis==="manual") $("#mManual").checked=true;
      const o=mergedOpts(it,opts);
      $("#mOpts").innerHTML=Object.keys(it.opts).map(k=>{ const d=OPT_DEFS[k]||{label:k}; const v=o[k];
        if(d.type==="select") return "<label class='fld "+(d.wide?"w-lg":"w-sm")+"'><span>"+h(d.label)+"</span><select data-o='"+k+"'>"+d.options.map(x=>{ const ov=typeof x==="object"?x.value:x, ol=typeof x==="object"?T(x.label):x; return "<option value='"+h(ov)+"'"+(String(ov)===String(v)?" selected":"")+">"+h(ol)+"</option>"; }).join("")+"</select></label>";
        return "<label class='fld w-sm'><span>"+h(d.label)+"</span><input data-o='"+k+"' type='"+(d.type==="text"?"text":"number")+"' step='0.01' value='"+h(v)+"'></label>"; }).join("");
      $("#mOpts").querySelectorAll("[data-o]").forEach(el=>el.addEventListener("input",()=>{ const k=el.dataset.o; const d=OPT_DEFS[k]||{}; opts[k]=(d.type==="text"||d.type==="select")?el.value:num(el.value); refresh(); }));
      if(!keepRate){ const g=libNative(it.id); $("#mRate").value = g?r2(g.mat):""; $("#mLab").value = g?r2(g.lab):""; if(g){ $("#mCur").value=g.cur; $("#mLabCur").value=g.labCur; }
        const o=libOther(it.id); matLibHint(m.box,o?{mat:g&&g.mat?[]:o.mat,lab:g&&g.lab?[]:o.lab}:null); }
    }
    $("#mQtyWrap").hidden=!$("#mManual").checked;
    refresh();
  }
  function basisNow(){ const it=curItem(); return it?it.basis:cust.basis; }
  function draft(){
    const it=curItem(); const o=it?mergedOpts(it,opts):custOpts(cust);
    const t = isGeneral ? {floorId:cfg.floorId||(editing&&editing.floorId)||null, unitId:cfg.unitId||(editing&&editing.unitId)||null} : {roomId:(previewRoom()||{}).id};
    return Object.assign({itemId:it?it.id:"custom",basis:basisNow(),opts:o,qtyMode:$("#mManual").checked?"manual":"auto",quantity:num($("#mQty").value)},t);
  }
  function refresh(){
    const it=curItem(); const d=draft(); const bas=basisNow(); const u=it?it.unit:cUnit();
    let autoTxt="";
    if(bas!=="manual"){
      const ctx=d.roomId?{room:R(d.roomId)}:(isGeneral?{levelArea:levelArea(d),floorId:d.floorId||null,unitId:d.unitId||null}:null);
      if(ctx && (ctx.room||isGeneral)){ const r=computeBasis(bas,ctx,d.opts); autoTxt="<b class='num'>"+fmt(r.q,2)+" "+h(u)+"</b> <span class='muted small'>"+h(r.f)+"</span>"+(cfg.mode==="bulk"||checked.size>1?" <span class='muted small'>(preview room; each room is measured separately)</span>":"");
        if($("#mQty").value==="" ) $("#mQty").value=r2(r.q); }
      else autoTxt="<span class='muted small'>Select at least one room to measure.</span>";
    } else autoTxt="<span class='muted small'>This item is entered manually"+(u?" in "+h(u):"")+".</span>";
    $("#mAuto").innerHTML="<span class='lbl'>Quantity</span> "+($("#mManual").checked?"<span class='muted small'>Manual</span>":autoTxt);
    const q = $("#mManual").checked ? num($("#mQty").value) : (bas!=="manual" ? liQty(Object.assign({},d,{qtyMode:"auto"})) : num($("#mQty").value));
    const wp=Math.max(0,num(d.opts.waste,0)); const gq=q*(1+wp/100);
    let bd=[]; try{ bd = it ? (it.bd&&BD[it.bd]?BD[it.bd](gq,d.opts,it.name,it.unit,d.roomId&&R(d.roomId)?geo(R(d.roomId)):null):[]) : customBd(gq,cust,cName()||T("Custom item"),u); bd=concFill(bd,concWay(),concK); }catch(e){ bd=[]; }
    const mP=pOf(num($("#mRate").value),$("#mCur").value), lP=pOf(num($("#mLab").value),$("#mLabCur").value);
    $("#mBd").innerHTML = "<div class='wq'>Net <b class='num'>"+fmt(q,2)+"</b> + wastage "+fmt(wp,1)+"% <b class='num'>"+fmt(q*wp/100,2)+"</b> = total <b class='num'>"+fmt(gq,2)+" "+h(u)+"</b></div>"+
      (bd.length?"<span class='lbl'>To order</span><ul>"+bd.map(b=>"<li><b class='num'>"+qtyOut(b[2],b[1])+"</b> "+"<span>"+h(T(b[1]))+"</span> · <span>"+h(T(b[0]))+"</span>"+"</li>").join("")+"</ul>":"")+
      "<div class='amt'>Material "+fmtPair(pMul(mP,gq))+" + labour "+fmtPair(pMul(lP,q))+" = <b class='num'>"+fmtPair(pAdd(pMul(mP,gq),pMul(lP,q)))+"</b></div>";
    if($("#mCount")) $("#mCount").textContent="("+checked.size+" selected)";
  }
  function fillRooms(){
    const host=$("#mRooms"); if(!host) return;
    let s="";
    floors.forEach(f=>{ const fr=scopeRooms.filter(r=>r.floorId===f.id); if(!fr.length) return;
      s+="<div class='rc-g'><b>"+h(f.name)+"</b>"+fr.map(r=>"<label class='chk'><input type='checkbox' data-rid='"+h(r.id)+"'"+(checked.has(r.id)?" checked":"")+"> "+h((r.unitId&&U(r.unitId)?U(r.unitId).name+" › ":"")+r.name)+" <span class='muted small'>"+h((ROOM_TYPES[r.type]||ROOM_TYPES.other).label)+"</span></label>").join("")+"</div>"; });
    host.innerHTML=s||"<p class='hint'>No rooms in this scope yet.</p>";
    host.querySelectorAll("[data-rid]").forEach(cb=>cb.addEventListener("change",()=>{ cb.checked?checked.add(cb.dataset.rid):checked.delete(cb.dataset.rid); refresh(); }));
  }
  function pickMine(id){ const x=myMats.find(y=>y.id===id); if(!x) return; cust=Object.assign(custDefaults(isGeneral,surface),x.cm||{},{basis:x.basis,waste:num(x.waste,0)});
    $("#mCName").value=x.name; $("#mCUnit").value=x.unit||"m2"; { const sc=slotOf(CUR_INFO[x.cur]?x.cur:"IQD"), sl=slotOf(CUR_INFO[x.labCur||x.cur]?(x.labCur||x.cur):"IQD"); $("#mRate").value=x.rate!=null&&sc?x.rate:""; $("#mLab").value=x.lab!=null&&sl?x.lab:""; if(sc) $("#mCur").value=sc; if(sl) $("#mLabCur").value=sl;
      matLibHint(m.box,{mat:!sc&&num(x.rate)>0?[[x.cur,num(x.rate)]]:[],lab:!sl&&num(x.lab)>0?[[x.labCur||x.cur,num(x.lab)]]:[]}); } $("#mSaveMy").checked=false; }
  // events
  m.box.querySelectorAll("[data-sf]").forEach(b=>b.addEventListener("click",()=>{ surface=b.dataset.sf; m.box.querySelectorAll("[data-sf]").forEach(x=>x.classList.toggle("on",x===b)); opts={}; cust=custDefaults(isGeneral,b.dataset.sf); itemId=null; $("#mQty").value=""; fillItems(); fillOpts(); }));
  $("#mItem").addEventListener("change",()=>{ itemId=$("#mItem").value; opts={}; $("#mQty").value=""; if(/^my:/.test(itemId)) pickMine(itemId.slice(3)); else if(itemId==="custom"){ cust=custDefaults(isGeneral,surface); $("#mCName").value=""; $("#mRate").value=""; $("#mLab").value=""; $("#mSaveMy").checked=true; }
    fillOpts(); if(isCust()&&!cName()) setTimeout(()=>$("#mCName").focus(),0); });
  $("#mManual").addEventListener("change",()=>{ $("#mManual").dataset.touched="1"; $("#mQtyWrap").hidden=!$("#mManual").checked; refresh(); });
  ["#mQty","#mRate","#mLab","#mCUnit","#mCName"].forEach(s=>$(s).addEventListener("input",refresh)); ["#mCur","#mLabCur"].forEach(s=>$(s).addEventListener("change",refresh));
  m.box.querySelectorAll("[data-q]").forEach(b=>b.addEventListener("click",()=>{
    const base=previewRoom(); const q=b.dataset.q;
    if(q==="none") checked.clear();
    else scopeRooms.forEach(r=>{ if(q==="all" || (base && ((q==="same-unit"&&base.unitId&&r.unitId===base.unitId)||(q==="same-floor"&&r.floorId===base.floorId)||(q==="same-type"&&r.type===base.type)))) checked.add(r.id); });
    fillRooms(); refresh(); }));
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });

  // init
  fillItems();
  if(editing){
    $("#mRate").value=editing.unitCost; $("#mLab").value=num(editing.labourRate); $("#mCur").value=liCur(editing); $("#mLabCur").value=liLabCur(editing); $("#mNotes").value=editing.details||"";
    if(itemId==="custom"){ $("#mCName").value=editing.item; $("#mCUnit").value=editing.unit; }
    $("#mManual").checked = editing.qtyMode!=="auto"; $("#mQty").value=num(editing.quantity)||liQty(editing);
    fillOpts(true);
  } else fillOpts();
  fillRooms();

  m.box.querySelector("[data-ok]").onclick=()=>{
    if(busy) return stillBusy();
    const it=curItem(); const manual=$("#mManual").checked;
    if(!it && !cName()){ toast(T("Type the material name")); $("#mCName").focus(); return; }
    const rate=num($("#mRate").value), lab=num($("#mLab").value); const notes=$("#mNotes").value; const rc=$("#mCur").value, lc=$("#mLabCur").value;
    const name = it?it.name:cName(); const unit = it?it.unit:cUnit();
    const base={itemId:it?it.id:"custom",item:name,unit,category:it?it.trade:(SURF[surface].label),surface,opts:it?mergedOpts(it,opts):custOpts(cust),basis:basisNow(),qtyMode:manual?"manual":"auto",unitCost:rate,labourRate:lab,cur:rc,labCur:lc,details:notes};
    let targets;
    if(editing) targets=[{roomId:editing.roomId||null,unitId:editing.unitId||null,floorId:editing.floorId||null}];
    else if(isGeneral) targets=[{roomId:null,unitId:cfg.unitId||null,floorId:cfg.floorId||null}];
    else{ targets=[...checked].map(id=>({roomId:id,unitId:null,floorId:null})); if(!targets.length){ toast("Tick at least one room"); return; } }
    m.close();
    guard(async()=>{
    if(!it && !editing && $("#mSaveMy").checked){ try{ const ex=myMats.find(x=>x.name.toLowerCase()===name.toLowerCase()&&x.surface===surface); await saveMyMat({id:ex?ex.id:newKey().slice(0,12),name,unit,surface,basis:cust.basis,cm:Object.assign({},cust),waste:num(cust.waste,0),rate,lab,cur:curOf(rc),labCur:curOf(lc)}); }catch(e){ toast(T("The item is in the bill, but it was not added to your own materials: no connection."),8000); } }
    if(targets.length>3) toast("Adding to "+targets.length+" rooms…");
    for(const t of targets){
      const d=Object.assign({},base,t);
      d.quantity = manual ? num($("#mQty").value) : liQty(Object.assign({},d));
      d.total=r2(d.quantity*rate);
      await saveItem(d, editing?editing.id:null);
    }
    if(it && $("#mSaveRate").checked){ await saveLibRate(it.id,rate,lab,rc,lc); }
    await refreshTotals(); render(); toast(editing?"Saved":targets.length>1?"Added to "+targets.length+" rooms":"Added"); });
  };
};
