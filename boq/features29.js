/* ============================================================
   v3.1 — walls in the bill: a wall's body is counted once (masonry "from plan"),
   finishes stay per room per face (unchanged). Walls between apartments are double
   by default (project setting); any wall can be switched on the plan.
   ============================================================ */
OPT_DEFS.fromPlan={label:"Length",type:"select",wide:true,def:"typed",options:[
  {value:"typed",label:"Typed length"},{value:"all",label:"From plan: all walls"},{value:"outside",label:"From plan: outside walls"},
  {value:"inside",label:"From plan: inside walls"},{value:"party",label:"From plan: walls between apartments"}]};
// masonry measured by length can take its length from the plan
CATALOG.forEach(it=>{ if(it.surface==="masonry"&&(it.basis==="len"||it.basis==="len_h")&&it.opts.fromPlan===undefined) it.opts.fromPlan="typed"; });

// a plan counts only where something has been placed (saved position, or a room traced from a drawing)
function plPlaced(s){
  if(s.kind==="unit") return rooms.some(r=>r.unitId===s.id&&(r.plan||pcDefaultPlace(r)));
  return rooms.some(r=>r.floorId===s.id&&(r.plan||pcDefaultPlace(r)))||units.some(u=>u.floorId===s.id&&(u.planInst||[]).length>0);
}
// how this project measures a wall: along its centre line (projects made since 3.2.2, or switched in Wall settings), else between the rooms' inside faces
const plCentre=()=>!!P&&P.wallMeasure==="centre", plRule=()=>plCentre()?"centre":"clear";
// who may change it: the rule is for the whole bill, so a manager; the BOQ app has no roles
//@{full
const plMayRule=()=>canManage();
//@}
//@{boq
const plMayRule=()=>plCanEdit();
//@}
// metres of wall body of a kind for an item's level: its apartment, its floor (one copy — the floor's repeat is applied as usual),
// or the whole project (every floor × its repeat). null when nothing there is placed yet. Told with it: how many plans are walls (walled) and how many
// are not (plain: 3.1's rule, inside faces), apartments a walled floor does not count (late), metres of wall that close no room (free)
function plPlanLength(ctx,kind){
  const scopes=ctx.unitId?[{kind:"unit",id:ctx.unitId,m:1}]:ctx.floorId?[{kind:"floor",id:ctx.floorId,m:1}]:floors.map(f=>({kind:"floor",id:f.id,m:rep(f)}));
  const m={L:0,walled:0,plain:0,late:0,free:0};
  scopes.forEach(s=>{ const g=plMeasured(s); if(!g) return; m.L+=(Number(g.t[kind])||0)*s.m;
    if(g.walled){ m.walled++; if(kind==="all"||kind==="outside") m.free+=g.t.free*s.m; m.late+=g.late; } else m.plain++; });
  m.L=Math.round(m.L*1e4)/1e4; return m.walled||m.plain?m:null;
}
// one plan's wall lengths, remembered: a bill with a few wall lines asks for them hundreds of times for one screen. The key is everything they come from
// (a new thing the geometry reads must be named here: tests_mr/mr_lib.js compares the remembered lengths with fresh ones at the end of every test)
const plLenMemo=new Map();
function plLenKey(s){ const f=s.kind==="floor"?F(s.id):null, us=units.filter(u=>f?u.floorId===f.id:u.id===s.id), on=new Set(us.map(u=>u.id));
  return JSON.stringify([plRule(),P&&P.partyDouble,P&&P.wallThk,f&&f.plan,us.map(u=>[u.id,rep(u),u.planInst,u.plan]),
    rooms.filter(r=>on.has(r.unitId)||f&&r.floorId===f.id).map(r=>[r.id,r.unitId,r.floorId,r.sortOrder,r.plan,r.polygon,r.lengthM,r.widthM,r.floorAreaM2])]); }
function plMeasured(s){ const id=s.kind+":"+s.id, key=plLenKey(s), had=plLenMemo.get(id); if(had&&had.key===key) return had.v; let v=null;
  if(typeof wlHas==="function"&&wlHas(s)) v={walled:true,t:wlTotals(s),late:s.kind==="floor"?wlLate(s).filter(x=>rooms.some(r=>r.unitId===x.id)).length:0};
  else if(plPlaced(s)) v={walled:false,t:pcWallTotals(pcWalls(plItems(s).items,plWallOpts(s))),late:0};
  plLenMemo.set(id,{key,v}); return v; }
// the rule in words, put together in the person's language (the page translator would take a note that begins with a number for part of the text before it)
function plLengthSay(m){ const c=plCentre(), one=c&&!m.walled&&m.plain===1, say=[T(one?"From plan, each wall once, inside faces: plan not turned into walls yet":c&&m.walled?"From plan, each wall once, centre lines":"From plan, each wall once, inside faces")];
  if(c&&m.plain&&!one) say.push(wlN(m.plain,"1 plan not turned into walls yet is measured between inside faces","{0} plans not turned into walls yet are measured between inside faces"));
  if(m.free>=0.005) say.push(T(c?"includes {0} m of wall that closes no room":"{0} m of wall closes no room and is not counted").replace("{0}",fmt(m.free,2)));
  if(m.late) say.push(wlN(m.late,"1 apartment not turned into walls yet is not counted","{0} apartments not turned into walls yet are not counted"));
  return say.join(" · ")+" · "; }
{ const _cb=computeBasis; computeBasis=function(basis,ctx,o){
    if((basis==="len"||basis==="len_h")&&o&&o.fromPlan&&o.fromPlan!=="typed"&&ctx&&!ctx.room){
      const m=plPlanLength(ctx,o.fromPlan);
      if(m){ const r=_cb(basis,ctx,Object.assign({},o,{len:m.L})); return {q:r.q,f:plLengthSay(m)+r.f}; }
      const r=_cb(basis,ctx,o); return {q:r.q,f:r.f+" (typed — nothing placed on the plan yet)"};
    }
    return _cb(basis,ctx,o); }; }

// the project's wall length by a rule: its walled plans only, each floor × its repeat (a floor that is not walls yet: the apartments on it that are)
function plProjectLength(rule){ const uOf=f=>units.filter(u=>u.floorId===f.id&&wlHas({kind:"unit",id:u.id})); let L=0, free=0; const add=(t,m)=>{ L+=t.all*m; free+=t.free*m; };
  floors.forEach(f=>{ const s={kind:"floor",id:f.id}; if(wlHas(s)) add(wlTotals(s,rule),rep(f)); else uOf(f).forEach(u=>add(wlTotals({kind:"unit",id:u.id},rule),rep(u)*rep(f))); }); return {L:Math.round(L*1e4)/1e4,free}; }
// the question before the project's rule changes: the length now and then (then = with everything else in the window as well)
async function plAskRule(rule,next){ const old={partyDouble:P.partyDouble}, a=plProjectLength(plRule()).L; P.partyDouble=next.partyDouble; const b=plProjectLength(rule); Object.assign(P,old); const c=rule==="centre";
  const say=[T(c?"Wall lengths taken from the plan will be longer by about one wall thickness at every corner.":"Wall lengths taken from the plan will be shorter by about one wall thickness at every corner.")];
  if(b.free>=0.005) say.push(T(c?"Walls that close no room are counted too.":"Walls that close no room are not counted any more."));
  if(a||b.L) say.push("<b>"+h(T("In this project: {0} m becomes {1} m.").replace("{0}",fmt(a,2)).replace("{1}",fmt(b.L,2)))+"</b>");
  if([...floors.map(f=>({kind:"floor",id:f.id})),...units.map(u=>({kind:"unit",id:u.id}))].some(s=>!wlHas(s)&&plPlaced(s))) say.push(T("Plans that are not walls yet follow when they are opened in Edit."));
  say.push(T("Everyone working on this project must have version 3.2.2 or newer."));
  if(await openModal({title:T(c?"Measure walls on centre lines?":"Measure walls between inside faces?"),message:say.join(" "),ok:T("Save")})===null) return false;
  logAct(c?"Wall lengths now on centre lines":"Wall lengths now between inside faces",fmt(a,2)+" m → "+fmt(b.L,2)+" m"); return true; }

// on the plan: a selected wall can be single or double; project setting for walls between apartments and thicknesses
function plWallTools(scope,data){
  let s="<button class='btn ghost small' data-act='plWallSet'>"+h(T("Wall settings"))+"</button>";
  if(!plSel||plSel.kind!=="wall") return s;
  const w=pcWalls(data.items,plWallOpts(scope)).find(x=>x.key===plSel.id); if(!w) return s;
  const kind={outside:"Outside wall",inside:"Inside wall",party:"Wall between apartments"}[w.kind]||"";
  return s+"<span class='pl-wallinfo small'><b>"+h(T(kind))+"</b> · "+fmt(w.len,2)+" m</span>"+
    "<div class='seg pl-wseg'><button class='"+(w.double?"":"on")+"' data-act='plWallType' data-v='single' aria-pressed='"+(!w.double)+"'>"+h(T("Single wall"))+"</button>"+
    "<button class='"+(w.double?"on":"")+"' data-act='plWallType' data-v='double' aria-pressed='"+(!!w.double)+"'>"+h(T("Double wall"))+"</button></div>";
}
Object.assign(ACT,{
  plWallType:async d=>{ if(!plCanEdit()) return; if(!plSel||plSel.kind!=="wall") return; const scope=planScope(), doc=plDoc(scope); if(!doc) return;
    const plan=Object.assign({},doc.plan||{}); plan.walls=Object.assign({},plan.walls||{}); plan.walls[plSel.id]={double:d.v==="double"};
    doc.plan=plan; await pdoc(scope.kind==="unit"?"units":"floors",doc.id).update({plan}); await refreshTotals(); render(); },
  plWallSet:async()=>{ if(!plCanEdit()) return; const T0=plThk(), boss=plMayRule();
    const f=await openModal({title:T("Wall settings"),ok:T("Save"),message:T("Used for the plan, the 3D view and masonry measured from the plan."),fields:[
      {name:"party",label:T("Walls between apartments"),type:"select",value:P.partyDouble===false?"single":"double",options:[{value:"double",label:T("Double wall")},{value:"single",label:T("Single wall")}]},
      {name:"outside",label:T("Outside wall thickness (m)"),type:"number",step:"0.01",value:T0.outside},
      {name:"inside",label:T("Inside wall thickness (m)"),type:"number",step:"0.01",value:T0.inside},
      {name:"leaf",label:T("Each wall of a double wall (m)"),type:"number",step:"0.01",value:T0.leaf},
      {name:"gap",label:T("Gap in a double wall (m)"),type:"number",step:"0.01",value:T0.gap}].concat(boss?[{name:"measure",label:T("Wall lengths in the bill"),type:"select",value:plRule(),options:[{value:"centre",label:T("Centre lines")},{value:"clear",label:T("Between inside faces (as before)")}]}]:[])});
    if(!f) return; const pos=(v,d)=>{ const n=parseFloat(String(v).replace(",",".")); return n>0&&n<2?n:d; };
    const wallThk={outside:pos(f.outside,T0.outside),inside:pos(f.inside,T0.inside),leaf:pos(f.leaf,T0.leaf),gap:pos(f.gap,T0.gap)};
    const next={partyDouble:f.party!=="single",wallThk}; if(f.measure&&f.measure!==plRule()){ if(!await plAskRule(f.measure,next)) return; next.wallMeasure=f.measure; }
    Object.assign(P,next); await projDoc().update(next); await refreshTotals(); render(); }
});
// room sizes change when walls move: keep the project totals up to date
//@{full
{ const _ps=plSave; plSave=async function(fr){ await _ps(fr); try{ await refreshTotals(); }catch(e){} plSiteSoon(); }; }
//@}
//@{boq
{ const _ps=plSave; plSave=async function(fr){ await _ps(fr); try{ await refreshTotals(); }catch(e){} }; }
//@}
//@{full
// the site app's copy follows plan changes (a few seconds later, once)
function plSiteSoon(){ if(typeof publishSite==="function") sendLater("site",3000,()=>publishSite()); }

//@}