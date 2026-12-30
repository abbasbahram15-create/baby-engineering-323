/* ============================================================
   v23 — unit converter  ·  water & pipes calculator (plumbing BOQ)
   ============================================================ */
G("services","Plumbing & Drainage",[
  ["n_ppr63","PPR pipe 63 mm","mL","manual",{waste:10},"pipe4"],
  ["n_pprfit","PPR fittings (elbows, tees, couplings)","No.","manual",{waste:5},null],
  ["n_pvcfit","PVC-U drainage fittings (bends, tees, Y-junctions)","No.","manual",{waste:5},null],
  ["n_ballv","Ball valve","No.","manual",{},null],
  ["n_insul","Hot-water pipe insulation","mL","manual",{waste:10},null],
  ["n_clamp","Pipe clamps and supports","No.","manual",{waste:5},null],
  ["n_cleanout","Cleanout / access plug","No.","manual",{},null],
  ["n_float","Tank float valve","No.","manual",{},null]
]);

/* ---------------- UNIT CONVERTER ---------------- */
const UCONV={
  length:{label:"Length",units:[["mm",0.001],["cm",0.01],["m",1],["km",1000],["in",0.0254],["ft",0.3048],["yd",0.9144]]},
  area:{label:"Area",units:[["cm²",1e-4],["m²",1],["in²",0.00064516],["ft²",0.09290304],["olk",625],["dunam",2500],["hectare",10000]]},
  volume:{label:"Volume",units:[["L",0.001],["m³",1],["US gallon",0.003785411784],["UK gallon",0.00454609],["ft³",0.028316846592],["cm³",1e-6]]},
  weight:{label:"Weight",units:[["g",0.001],["kg",1],["ton",1000],["lb",0.45359237],["oz",0.028349523125]]},
  pressure:{label:"Pressure",units:[["bar",1],["psi",0.0689475729],["kPa",0.01],["m of water",0.0980665]]}
};
// nominal pipe sizes as used on Iraqi sites: inch ↔ steel DN ↔ PPR outside diameter ↔ PVC-U outside diameter
const PIPE_SIZES=[["½\"","15","20","—"],["¾\"","20","25","—"],["1\"","25","32","—"],["1¼\"","32","40","40"],["1½\"","40","50","50"],["2\"","50","63","50 / 63"],["2½\"","65","75","75"],["3\"","80","90","90"],["4\"","100","110","110"],["5\"","125","125","125"],["6\"","150","160","160"],["8\"","200","200","200"]];
function unitConverter(){
  let cat="length", from="cm", val=1;
  const body="<div class='surf-pick' id='ucCat'>"+Object.keys(UCONV).map(k=>"<button type='button' class='sp"+(k===cat?" on":"")+"' data-uc='"+k+"'>"+h(T(UCONV[k].label))+"</button>").join("")+"<button type='button' class='sp' data-uc='pipe'>"+h(T("Pipe sizes"))+"</button></div><div id='ucBody'></div>";
  const m=modalShell(T("Unit converter"),body,{ok:T("Close"),cancel:false,wide:true}); const $=q=>m.box.querySelector(q);
  const rawU=x=>{ const a=Math.abs(x); return a===0?"0":a>=1e12||a<1e-6?x.toExponential(4):String(+x.toPrecision(7)); }; const fmtU=x=>{ const a=Math.abs(x); return a===0||a>=1e12||a<1e-6?rawU(x):nf(x.toPrecision(7),0,6); };
  function paint(){
    if(cat==="pipe"){ $("#ucBody").innerHTML="<p class='hint'>"+h(T("Pipe sizes are called by inches on site. The plastic pipe is ordered by its outside diameter in mm."))+"</p><div class='tbl-wrap'><table class='uc-pipe'><thead><tr><th>"+h(T("Inch size"))+"</th><th class='r'>"+h(T("Steel pipe DN (mm)"))+"</th><th class='r'>"+h(T("PPR outside Ø (mm)"))+"</th><th class='r'>"+h(T("PVC-U outside Ø (mm)"))+"</th></tr></thead><tbody>"+PIPE_SIZES.map(r=>"<tr><td class='num strong'>"+r[0]+"</td><td class='r num'>"+r[1]+"</td><td class='r num'>"+r[2]+"</td><td class='r num'>"+r[3]+"</td></tr>").join("")+"</tbody></table></div>"; return; }
    const U=UCONV[cat].units; if(!U.some(u=>u[0]===from)) from=U[1][0];
    const f=(U.find(u=>u[0]===from)||U[0])[1]; const base=num(val)*f;
    $("#ucBody").innerHTML="<div class='uc-in'><input id='ucVal' type='number' step='any' value='"+h(val)+"' aria-label='"+h(T("Value"))+"'><select id='ucFrom' class='notr'>"+U.map(u=>"<option value='"+h(u[0])+"'"+(u[0]===from?" selected":"")+">"+h(T(u[0]))+"</option>").join("")+"</select></div>"+
      "<div class='uc-grid'>"+U.filter(u=>u[0]!==from).map(u=>{ const r=base/u[1]; return "<button type='button' class='uc-r' data-copy='"+h(rawU(r))+"' title='"+h(T("Copy"))+"'><b class='num'>"+h(fmtU(r))+"</b><span>"+h(T(u[0]))+"</span></button>"; }).join("")+"</div>"+
      (cat==="area"?"<p class='hint'>"+h(T("1 dunam = 2,500 m² = 4 olk. 1 olk = 625 m²."))+"</p>":"")+(cat==="length"?"<p class='hint'>"+h(T("1 inch = 2.54 cm. 1 foot = 12 inches = 30.48 cm."))+"</p>":"");
    const vi=$("#ucVal"); vi.addEventListener("input",()=>{ val=vi.value; const p=vi.selectionStart; paint(); const n=$("#ucVal"); n.focus(); try{ n.setSelectionRange(p,p); }catch(e){} });
    $("#ucFrom").addEventListener("change",e=>{ from=e.target.value; paint(); });
    m.box.querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>copyText(b.dataset.copy));
  }
  m.box.querySelectorAll("[data-uc]").forEach(b=>b.addEventListener("click",()=>{ cat=b.dataset.uc; m.box.querySelectorAll("[data-uc]").forEach(x=>x.classList.toggle("on",x===b)); if(cat!=="pipe") from=cat==="length"?"cm":UCONV[cat].units[1][0]; val=1; paint(); }));
  m.box.querySelectorAll("[data-x],[data-ok]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  paint(); const vi=$("#ucVal"); if(vi){ vi.focus(); vi.select(); }
}

/* ---------------- WATER & PIPES CALCULATOR ---------------- */
const FIX=[["wc","p_wc","WC"],["basin","p_basin","Wash basin"],["shower","p_shower","Shower"],["bath","p_bath","Bathtub"],["ksink","p_ksink","Kitchen sink"],["washer","p_washer","Washing machine"],["fdrain","p_fdrain","Floor drain"],["heater","p_heater","Water heater"]];
function scopeOf(target){ // multiplier for an item inside the chosen scope (project / floor / apartment)
  return li=>{ const r=li.roomId?R(li.roomId):null; const fl=r?r.floorId:li.floorId||(li.unitId&&U(li.unitId)?U(li.unitId).floorId:null); const un=r?r.unitId:li.unitId;
    if(target.unitId) return un===target.unitId?1:0;
    if(target.floorId) return fl===target.floorId?(un&&U(un)?rep(U(un)):1):0;
    return liMult(li); }; }
function countFixtures(target){
  const w=scopeOf(target); const c={}; FIX.forEach(f=>c[f[0]]=0); let found=false;
  items.forEach(li=>{ const f=FIX.find(x=>x[1]===li.itemId); if(!f) return; const k=w(li); if(!k) return; found=true; c[f[0]]+=liQty(li)*k; });
  const wet={bath:0,kit:0};
  rooms.forEach(r=>{ const k=w({roomId:r.id}); if(!k) return; if(r.type==="bathroom") wet.bath+=k; if(r.type==="kitchen") wet.kit+=k; });
  if(!found){ c.wc=wet.bath; c.basin=wet.bath; c.shower=wet.bath; c.fdrain=wet.bath; c.ksink=wet.kit; c.heater=wet.bath; c.washer=wet.kit; }
  Object.keys(c).forEach(k=>c[k]=Math.round(c[k]));
  return {c,found,wet};
}
function plumbCfg(target){
  const fx=countFixtures(target); const all=!target.floorId&&!target.unitId;
  const storeys=all?Math.max(1,floors.reduce((a,f)=>a+rep(f),0)):1;
  const unitsPerFloor=Math.max(1,...floors.map(f=>units.filter(u=>u.floorId===f.id).reduce((a,u)=>a+rep(u),0)));
  const apts=all?Math.max(1,units.reduce((a,u)=>a+rep(u)*rep(F(u.floorId)||{repeat:1}),0)):target.unitId?1:Math.max(1,units.filter(u=>u.floorId===target.floorId).reduce((a,u)=>a+rep(u),0));
  return Object.assign({},fx.c,{found:fx.found,storeys,risers:all?unitsPerFloor:0,sh:3.2,run:6,drun:4,branch:4,wet:Math.max(1,Math.round(fx.wet.bath+fx.wet.kit)),main:all?15:0,street:all?15:0,persons:apts*5,lpd:150,days:1,tank:all?2000:0,pumps:all?1:0});
}
function plumbCalc(c){
  const n=k=>Math.max(0,num(c[k])); const out=[];
  const hot=n("basin")+n("shower")+n("bath")+n("ksink"), cold=n("wc")+n("basin")+n("shower")+n("bath")+n("ksink")+n("washer")+n("heater");
  const H=n("storeys")*n("sh");
  const add=(id,label,inch,q)=>{ if(q>0.0001) out.push({id,label,inch,q:r2(q),unit:(CAT_BY_ID[id]||{unit:""}).unit}); };
  const p20=(hot+cold)*n("run"), p25=n("wet")*n("branch"), p32=n("risers")*(H+3), p40=n("main");
  add("n_ppr20","PPR pipe 20 mm","½\"",p20); add("n_ppr25","PPR pipe 25 mm","¾\"",p25); add("n_ppr32","PPR pipe 32 mm","1\"",p32); add("n_ppr40","PPR pipe 40 mm","1¼\"",p40);
  add("n_pprfit","PPR fittings","",Math.ceil((p20+p25)/1.2+(p32+p40)/3));
  add("n_insul","Hot-water pipe insulation","",hot*n("run"));
  add("p_angle","Angle valve","",n("wc")+2*n("basin")+2*n("ksink")+n("washer")+n("heater"));
  add("n_ballv","Ball valve","",n("wet")+n("risers")+(n("pumps")?3:0));
  const d50=(n("basin")+n("shower")+n("bath")+n("ksink")+n("washer")+n("fdrain"))*n("drun");
  const d110=n("wc")*1.5+n("wet")*3+n("risers")*(H+1);
  const d75=n("risers")*(H+1); const d160=n("street");
  add("n_pvc50","PVC-U drainage pipe 50 mm","2\"",d50); add("n_pvc75","PVC-U pipe 75 mm (vent stack)","3\"",d75); add("n_pvc110","PVC-U drainage pipe 110 mm","4\"",d110); add("n_pvc160","PVC-U drainage pipe 160 mm","6\"",d160);
  add("n_pvcfit","PVC-U drainage fittings","",Math.ceil((d50+d110)/1.5+(d75+d160)/3));
  add("n_cleanout","Cleanout / access plug","",n("risers")+(d160>0?1:0));
  add("n_clamp","Pipe clamps and supports","",Math.ceil((p20+p25+p32+p40)/1+(d50+d75+d110)/1.2));
  add("n_manhole","Manhole / inspection chamber","",d160>0?Math.ceil(d160/12)+1:0);
  const litres=n("persons")*n("lpd")*Math.max(0.5,n("days")); const tanks=n("tank")>0?Math.ceil(litres/n("tank")):0;
  if(litres>0&&n("tank")>0){ add("n_tank","Water tank",fmt(n("tank"),0)+" L",tanks); add("n_float","Tank float valve","",tanks); }
  add("n_pump","Water pump","",n("pumps"));
  return {out,litres,tanks,hot,cold,H};
}
function plumbModal(target){
  const c=plumbCfg(target);
  const N=(k,l,step)=>"<label class='fld w-sm'><span>"+h(T(l))+"</span><input type='number' min='0' step='"+(step||"1")+"' data-pc='"+k+"' value='"+h(c[k])+"'></label>";
  const body="<p class='hint'>"+h(T(c.found?"The fixtures below were counted from the WCs, basins, showers and sinks already in this project. Change any number.":"No sanitary fittings in the bill yet, so the fixtures below are estimated from your bathrooms and kitchens. Change any number."))+"</p>"+
    "<h4 class='sub-h'>"+h(T("Fixtures"))+"</h4><div class='row-fields'>"+FIX.map(f=>N(f[0],f[2])).join("")+"</div>"+
    "<h4 class='sub-h'>"+h(T("Building and pipe runs"))+"</h4><div class='row-fields'>"+N("storeys","Storeys")+N("sh","Storey height (m)","0.1")+N("risers","Risers (pipe shafts)")+N("wet","Wet rooms (bathrooms + kitchens)")+N("run","Supply pipe per point (m)","0.5")+N("branch","Branch pipe per wet room (m)","0.5")+N("drun","Drain pipe per fixture (m)","0.5")+N("main","Main from tank / pump (m)","1")+N("street","Drain to street / septic (m)","1")+"</div>"+
    (target.floorId||target.unitId?"<p class='hint'>"+h(T("Risers, water tank and pump belong to the whole building: open this calculator from the building level for them."))+"</p>":"")+"<h4 class='sub-h'>"+h(T("Water storage"))+"</h4><div class='row-fields'>"+N("persons","People")+N("lpd","Litres per person per day","10")+N("days","Days of storage","0.5")+N("tank","Tank size (L)","100")+N("pumps","Pumps")+"</div>"+
    "<label class='fld'><span>"+h(T("Name"))+"</span><input id='plName' value='"+h(T("Water supply and drainage"))+"'></label><div id='plOut'></div>";
  const m=modalShell(T("Water and pipes calculator"),body,{ok:T("Add to project"),wide:true}); const $=q=>m.box.querySelector(q);
  function calc(){ const r=plumbCalc(c);
    $("#plOut").innerHTML="<div class='sum-strip pl-sum'><div><span>"+h(T("Supply points"))+"</span><b class='num'>"+r.cold+" "+h(T("cold"))+" · "+r.hot+" "+h(T("hot"))+"</b></div><div><span>"+h(T("Water needed"))+"</span><b class='num'>"+fmt(r.litres,0)+" L</b><em>"+r.tanks+" × "+fmt(c.tank,0)+" L</em></div><div><span>"+h(T("Building height"))+"</span><b class='num'>"+fmt(r.H,1)+" m</b></div></div>"+
      "<div class='tbl-wrap'><table><thead><tr><th>"+h(T("Item"))+"</th><th>"+h(T("Inch size"))+"</th><th class='r'>"+h(T("Quantity"))+"</th></tr></thead><tbody>"+r.out.map(x=>"<tr><td>"+h(T(x.label))+"</td><td class='num'>"+h(x.inch)+"</td><td class='r num'>"+(x.unit==="No."?fmt(x.q,0):fmt(x.q,1))+" "+h(T(x.unit))+"</td></tr>").join("")+"</tbody></table></div>"+
      "<p class='hint'>"+h(T("Supply in PPR, drainage in PVC-U. Fittings, clamps and valves are typical allowances; check them against your drawings. Wastage is added in the bill."))+"</p>"; }
  m.box.querySelectorAll("[data-pc]").forEach(el=>el.addEventListener("input",()=>{ c[el.dataset.pc]=num(el.value); calc(); }));
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  calc();
  $("[data-ok]").onclick=()=>{ const r=plumbCalc(c); const name=$("#plName").value.trim()||T("Water supply and drainage"); m.close();
    guard(async()=>{ for(const x of r.out){ const it=CAT_BY_ID[x.id]; if(!it) continue; const data=newItemData(it,{},target); data.qtyMode="manual"; data.basis="manual"; data.roomId=null; data.quantity=x.q; if(x.id==="n_tank") data.item=it.name+" "+fmt(c.tank,0)+" L"; data.details=name+(x.inch?" · "+x.inch:""); data.total=r2(data.quantity*data.unitCost); await saveItem(data); }
      await refreshTotals(); render(); toast(T("Added {0} plumbing items").replace("{0}",r.out.length)); }); };
}
Object.assign(ACT,{ convert:()=>unitConverter(), plumb:d=>plumbModal({roomId:null,floorId:d.level==="project"?null:d.floor||null,unitId:d.level==="unit"?d.unit:null}) });
RO_ACTS.add("convert");
