/* ============================================================
   v28 — ELECTRICAL CALCULATOR
   Points per room → circuits, cables, conduit, boxes, breakers,
   boards, sub-mains, main feeder, earthing and the generator
   (national grid + local generator amperes / building generator).
   ============================================================ */
G("mep","Electrical Points",[
  ["e_cooker","Cooker / oven power point","No.","count",{count:1},null]
]);
G("services","Electrical",[
  ["e_cable15","Single-core copper cable 1.5 mm²","mL","manual",{waste:5},"cable"],
  ["e_cable10","Single-core copper cable 10 mm²","mL","manual",{waste:5},"cable"],
  ["e_conduit25","PVC rigid conduit 25 mm","mL","manual",{},"pieces3"],
  ["e_backbox","Back box (switch / socket)","No.","manual",{},null],
  ["e_jbox","Junction / ceiling box","No.","manual",{},null],
  ["e_cat6","TV / data cable (CAT6)","mL","manual",{waste:5},null],
  ["e_mcb10","MCB breaker 10 A","No.","manual",{},null],
  ["e_mcb16","MCB breaker 16 A","No.","manual",{},null],
  ["e_mcb20","MCB breaker 20 A","No.","manual",{},null],
  ["e_mcb32","MCB breaker 32 A","No.","manual",{},null],
  ["e_rcd","RCD 40 A 30 mA (earth leakage)","No.","manual",{},null],
  ["e_isol","Main isolator 63 A double pole","No.","manual",{},null]
]);
// [key, bill item ids that count as this point, label, cable id, conductors, run default (m), W per point, diversity]
const EPT=[["light",["e_light"],"Lighting points"],["socket",["e_socket","e_usb"],"Socket outlets"],["switch",["e_switch"],"Light switches"],["ac",["e_ac"],"AC points"],["heater",["e_heaterpt"],"Water heater points"],["cooker",["e_cooker"],"Cooker / oven points"],["data",["e_data","e_intercom","e_cctv"],"TV / data points"]];
const EPT_ADD={light:"e_light",socket:"e_socket",switch:"e_switch",ac:"e_ac",heater:"e_heaterpt",cooker:"e_cooker",data:"e_data"};
function estPoints(r){ const A=Math.max(1,num(r.floorAreaM2)), t=r.type||guessRoomType(r.name); const c={light:Math.max(1,Math.ceil(A/8)),socket:Math.ceil(A/8),switch:1,ac:0,heater:0,cooker:0,data:0};
  if(t==="bedroom"){ c.socket=Math.max(3,Math.ceil(A/5)); c.ac=1; c.data=1; }
  else if(t==="living"){ c.socket=Math.max(4,Math.ceil(A/5)); c.ac=Math.max(1,Math.ceil(A/25)); c.data=1; c.switch=2; }
  else if(t==="dining"){ c.socket=2; c.ac=A>12?1:0; }
  else if(t==="kitchen"){ c.socket=Math.max(5,Math.ceil(A/2)); c.cooker=1; }
  else if(t==="bathroom"){ c.light=1; c.socket=1; c.heater=1; }
  else if(t==="corridor"){ c.light=Math.max(1,Math.ceil(A/6)); c.socket=1; c.switch=2; }
  else if(t==="balcony"){ c.light=1; c.socket=1; }
  else if(t==="stair"){ c.light=2; c.socket=0; c.switch=2; }
  else if(t==="store"){ c.socket=2; }
  else if(t==="office"){ c.socket=Math.max(4,Math.ceil(A/4)); c.ac=1; c.data=2; }
  return c; }
function countPoints(target){
  const w=scopeOf(target); const c={}; EPT.forEach(p=>c[p[0]]=0); let found=false;
  items.forEach(li=>{ const p=EPT.find(x=>x[1].indexOf(li.itemId)>=0); if(!p) return; const k=w(li); if(!k) return; found=true; c[p[0]]+=liQty(li)*k; });
  if(!found) rooms.forEach(r=>{ const k=w({roomId:r.id}); if(!k) return; const e=estPoints(r); Object.keys(e).forEach(x=>c[x]+=e[x]*k); });
  Object.keys(c).forEach(k=>c[k]=Math.round(c[k]));
  const cab=items.filter(li=>["e_conduit","e_flex","e_cable25","e_cable4","e_cable6"].indexOf(li.itemId)>=0&&w(li)).length;
  return {c,found,cab};
}
function elecCfg(target){
  const pc=countPoints(target), pl=plumbCfg(target); const all=!target.floorId&&!target.unitId;
  const apts=Math.max(1,Math.round(pl.persons/5));
  return Object.assign({},pc.c,{found:pc.found,cab:pc.cab,all,apts,storeys:pl.storeys,sh:3.2,
    rLight:7,rSocket:8,rAc:10,rHeater:10,rCooker:8,rData:10,drop:3,
    perL:10,perS:8,sub:all&&pl.storeys>1?Math.round(pl.storeys*3.2/2+10):10,main:all?20:0,
    gen:"amps",acTon:1.5,genAc:1,addPts:!pc.found,addCab:true,addBoard:true});
}
const STD_KVA=[10,15,20,30,40,50,60,75,100,125,150,200,250,300,400,500,650,800,1000];
function elecCalc(c){
  const n=k=>Math.max(0,num(c[k])); const out=[]; const A=Math.max(1,n("apts"));
  const add=(id,label,q,note)=>{ q=r2(q); if(q>0.0001) out.push({id,label,q,note:note||"",unit:(CAT_BY_ID[id]||{unit:""}).unit}); };
  // circuits for the whole scope, then per board
  const cL=Math.ceil(n("light")/Math.max(1,n("perL"))), cS=Math.ceil(n("socket")/Math.max(1,n("perS"))), cA=n("ac"), cH=n("heater"), cC=n("cooker");
  const circuits=cL+cS+cA+cH+cC; const perDb=Math.ceil(circuits/A);
  const waysNeed=Math.ceil(perDb*1.2)+4; const ways=[6,8,12,18,24,36,48].find(x=>x>=waysNeed)||48;
  // cable: runs × 3 conductors (line, neutral, earth); switch drops × 2
  const L15=n("light")*n("rLight")*3+n("switch")*n("drop")*2, L25=n("socket")*n("rSocket")*3, L4=(n("ac")*n("rAc")+n("heater")*n("rHeater"))*3, L6=n("cooker")*n("rCooker")*3;
  const L10=A*n("sub")*3; const cat=n("data")*n("rData");
  // load
  const acW=n("acTon")*1200; const ptW=n("light")*60*0.8+n("socket")*180*0.3+n("ac")*acW*0.8+n("heater")*2000*0.5+n("cooker")*3000*0.5;
  const aptKW=ptW/A/1000, aptAmp=aptKW*1000/230; const mainA=[32,40,50,63,80,100].find(x=>x>=aptAmp*1.1)||100;
  const genW=(n("light")*60*0.8+n("socket")*180*0.3)/A+Math.min(n("genAc"),n("ac")/A)*acW; const genAmp=Math.ceil(genW/230);
  const bldKW=aptKW*A*(A>1?0.7:1); const kva=STD_KVA.find(x=>x>=bldKW/0.8)||Math.ceil(bldKW/0.8);
  if(c.addPts){ EPT.forEach(p=>add(EPT_ADD[p[0]],p[2],n(p[0]))); }
  if(c.addCab){
    add("e_cable15","Single-core copper cable 1.5 mm²",L15,T("lighting"));
    add("e_cable25","Single-core copper cable 2.5 mm²",L25,T("sockets"));
    add("e_cable4","Single-core copper cable 4 mm²",L4,T("AC and water heaters"));
    add("e_cable6","Single-core copper cable 6 mm²",L6,T("cooker"));
    add("e_cable10","Single-core copper cable 10 mm²",L10,T("sub-main to each board"));
    add("e_cat6","TV / data cable (CAT6)",cat);
    add("e_conduit","PVC rigid conduit 20 mm",n("light")*n("rLight")+n("switch")*n("drop")+n("socket")*n("rSocket")+cat);
    add("e_conduit25","PVC rigid conduit 25 mm",n("ac")*n("rAc")+n("heater")*n("rHeater")+n("cooker")*n("rCooker")+A*n("sub"));
    add("e_backbox","Back box (switch / socket)",n("switch")+n("socket")+n("ac")+n("heater")+n("cooker")+n("data"));
    add("e_jbox","Junction / ceiling box",n("light")+Math.ceil(n("light")/4));
  }
  if(c.addBoard){
    add("e_mcb10","MCB breaker 10 A",cL,T("lighting circuits")); add("e_mcb16","MCB breaker 16 A",cS,T("socket circuits"));
    add("e_mcb20","MCB breaker 20 A",cA+cH,T("one per AC / heater")); add("e_mcb32","MCB breaker 32 A",cC,T("cooker"));
    add("e_rcd","RCD 40 A 30 mA (earth leakage)",A*(perDb>12?2:1)); add("e_isol","Main isolator 63 A double pole",A);
    add("n_db","Distribution board",A,ways+"-way");
    if(c.all){ if(A>1) add("n_mdb","Main distribution board",1); add("n_feeder","Copper feeder cable 4×16 mm²",n("main")); add("n_earth","Earthing system",1); }
    if(c.gen==="amps"){ add("n_ats","Generator changeover switch (ATS)",A,T("one per apartment")); add("n_amps","Local generator (amperes) connection",A); }
    if(c.gen==="own"&&c.all){ add("n_gen","Generator",1,kva+" kVA"); add("n_ats","Generator changeover switch (ATS)",1,T("at the main board")); }
  }
  return {out,circuits,perDb,ways,aptKW,aptAmp,mainA,genAmp,kva,bldKW};
}
function elecModal(target){
  const c=elecCfg(target);
  const N=(k,l,step)=>"<label class='fld w-sm'><span>"+h(T(l))+"</span><input type='number' min='0' step='"+(step||"1")+"' data-ec='"+k+"' value='"+h(c[k])+"'></label>";
  const ck=(k,l)=>"<label class='chk'><input type='checkbox' data-eck='"+k+"'"+(c[k]?" checked":"")+"> "+h(T(l))+"</label>";
  const body="<p class='hint'>"+h(T(c.found?"The points below were counted from the electrical points already in this project. Change any number.":"No electrical points in the bill yet, so the points below are estimated from your rooms (type and area). Change any number."))+"</p>"+
    "<h4 class='sub-h'>"+h(T("Points"))+"</h4><div class='row-fields'>"+EPT.map(p=>N(p[0],p[2])).join("")+"</div>"+
    "<h4 class='sub-h'>"+h(T("Average cable run from the board (m)"))+"</h4><div class='row-fields'>"+N("rLight","Lighting","0.5")+N("rSocket","Sockets","0.5")+N("rAc","AC","0.5")+N("rHeater","Water heater","0.5")+N("rCooker","Cooker","0.5")+N("rData","TV / data","0.5")+N("drop","Switch drop","0.5")+"</div>"+
    "<h4 class='sub-h'>"+h(T("Circuits and boards"))+"</h4><div class='row-fields'>"+N("perL","Lights per circuit")+N("perS","Sockets per circuit")+N("apts","Boards (one per apartment / house)")+N("sub","Sub-main per board (m)","1")+(c.all?N("main","Main feeder from the meter (m)","1"):"")+N("acTon","AC size (ton)","0.5")+"</div>"+
    "<h4 class='sub-h'>"+h(T("Generator"))+"</h4><div class='seg' id='ecGen'>"+[["amps","Local generator (amperes)"],["own","Building generator"],["none","No generator"]].map(o=>"<button type='button' data-g='"+o[0]+"' class='"+(c.gen===o[0]?"on":"")+"'>"+h(T(o[1]))+"</button>").join("")+"</div>"+
    "<div class='row-fields' id='ecGenAc'>"+N("genAc","ACs to run on the generator (per apartment)")+"</div>"+
    "<h4 class='sub-h'>"+h(T("Add to the bill"))+"</h4><div class='chk-row'>"+ck("addPts","The points themselves")+ck("addCab","Cables, conduit and boxes")+ck("addBoard","Boards, breakers and generator")+"</div>"+
    (c.cab?"<p class='hint warn-t'>"+h(T("This project already has {0} cable or conduit items from the room templates. Untick “Cables, conduit and boxes” or delete those items, so cable is not counted twice.").replace("{0}",c.cab))+"</p>":"")+
    (target.floorId||target.unitId?"<p class='hint'>"+h(T("The main feeder, main board, earthing and building generator belong to the whole building: open this calculator from the building level for them."))+"</p>":"")+
    "<label class='fld'><span>"+h(T("Name"))+"</span><input id='ecName' value='"+h(T("Electrical installation"))+"'></label><div id='ecOut'></div>";
  const m=modalShell(T("Electrical calculator"),body,{ok:T("Add to project"),wide:true}); const $=q=>m.box.querySelector(q);
  function calc(){ const r=elecCalc(c); $("#ecGenAc").hidden=c.gen!=="amps";
    $("#ecOut").innerHTML="<div class='sum-strip pl-sum'><div><span>"+h(T("Circuits"))+"</span><b class='num'>"+r.circuits+"</b><em>"+h(T("per board"))+" "+r.perDb+" · "+r.ways+"-way</em></div>"+
      "<div><span>"+h(T("Load per apartment"))+"</span><b class='num'>"+fmt(r.aptKW,1)+" kW</b><em>≈ "+fmt(r.aptAmp,0)+" A · "+h(T("main breaker"))+" "+r.mainA+" A</em></div>"+
      (c.gen==="amps"?"<div><span>"+h(T("Generator amperes needed"))+"</span><b class='num'>"+r.genAmp+" A</b><em>"+h(T("per apartment"))+"</em></div>":c.gen==="own"?"<div><span>"+h(T("Building generator"))+"</span><b class='num'>"+r.kva+" kVA</b><em>"+fmt(r.bldKW,0)+" kW "+h(T("demand"))+"</em></div>":"")+"</div>"+
      (r.out.length?"<div class='tbl-wrap'><table><thead><tr><th>"+h(T("Item"))+"</th><th>"+h(T("For"))+"</th><th class='r'>"+h(T("Quantity"))+"</th></tr></thead><tbody>"+r.out.map(x=>"<tr><td>"+h(T(x.label))+"</td><td class='muted small'>"+h(x.note)+"</td><td class='r num'>"+(x.unit==="mL"?fmt(x.q,0):fmt(x.q,0))+" "+h(T(x.unit))+"</td></tr>").join("")+"</tbody></table></div>":"<p class='hint'>"+h(T("Nothing selected to add."))+"</p>")+
      "<p class='hint'>"+h(T("Lighting in 1.5 mm², sockets in 2.5 mm², AC and heaters in 4 mm², cooker in 6 mm², each run as line + neutral + earth. Loads use typical diversity. Check against your electrical drawings. Wastage is added in the bill."))+"</p>"; }
  m.box.querySelectorAll("[data-ec]").forEach(el=>el.addEventListener("input",()=>{ c[el.dataset.ec]=num(el.value); calc(); }));
  m.box.querySelectorAll("[data-eck]").forEach(el=>el.addEventListener("change",()=>{ c[el.dataset.eck]=el.checked; calc(); }));
  m.box.querySelectorAll("#ecGen [data-g]").forEach(b=>b.addEventListener("click",()=>{ c.gen=b.dataset.g; m.box.querySelectorAll("#ecGen [data-g]").forEach(x=>x.classList.toggle("on",x===b)); calc(); }));
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  calc();
  $("[data-ok]").onclick=()=>{ const r=elecCalc(c); if(!r.out.length) return toast(T("Nothing selected to add.")); const name=$("#ecName").value.trim()||T("Electrical installation"); m.close();
    guard(async()=>{ for(const x of r.out){ const it=CAT_BY_ID[x.id]; if(!it) continue; const data=newItemData(Object.assign({},it,{basis:"manual"}),{},target); data.qtyMode="manual"; data.basis="manual"; data.roomId=null; data.quantity=x.q;
        if(x.id==="n_db"||x.id==="n_gen") data.item=it.name+" "+x.note; data.details=name+(x.note&&x.id!=="n_db"&&x.id!=="n_gen"?" · "+x.note:""); data.total=r2(data.quantity*data.unitCost); await saveItem(data); }
      await refreshTotals(); render(); toast(T("Added {0} electrical items").replace("{0}",r.out.length)); }); };
}
Object.assign(ACT,{ elec:d=>elecModal({roomId:null,floorId:d.level==="project"?null:d.floor||null,unitId:d.level==="unit"?d.unit:null}) });
