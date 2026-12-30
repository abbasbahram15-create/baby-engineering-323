/* ============================================================
   v28 — MATERIAL PRICE TRACKER
   Record market prices over time (steel, cement, blocks, sand,
   the USD rate …), see the trend, and re-price a bill to the
   latest prices with a before / after comparison.
   Stored in the user's own space: <SPACE>/ph (entries) and
   <SPACE>/s/watch (which items are watched).
   ============================================================ */
let PH=null, WATCH=null;
const WATCH0={keys:["fx","s_rebar","c_cement","c_rmc","c_block","x_sand","x_gravel"],custom:{fx:{name:"USD exchange rate (1 USD = … IQD)",unit:"IQD"},c_cement:{name:"Cement (per ton)",unit:"ton"},c_rmc:{name:"Ready-mix concrete C30",unit:"m3"},c_block:{name:"Concrete block 20 cm (per piece)",unit:"No."}}};
async function loadPH(){ if(PH) return; try{ const s=await db.collection(SPACE()+"/ph").get(); PH=s.docs.map(d=>Object.assign({id:d.id},d.data())); }catch(e){ PH=[]; }
  try{ const w=await db.doc(SPACE()+"/s/watch").get(); WATCH=w.exists&&w.data().keys?w.data():JSON.parse(JSON.stringify(WATCH0)); }catch(e){ WATCH=JSON.parse(JSON.stringify(WATCH0)); } }
const saveWatch=()=>db.doc(SPACE()+"/s/watch").set({kind:"settings",keys:WATCH.keys,custom:WATCH.custom||{},updatedAt:Date.now()});
const phName=k=>{ const fp=fxPairOf(k); if(fp) return T("Exchange rate")+": 1 "+fp[0]+" = … "+fp[1]; const c=(WATCH&&WATCH.custom||{})[k]||WATCH0.custom[k]; if(c) return T(c.name); const it=CAT_BY_ID[k]; return it?T(it.name):k; };
const phUnit=k=>{ const fp=fxPairOf(k); if(fp) return fp[1]; const c=(WATCH&&WATCH.custom||{})[k]||WATCH0.custom[k]; if(c) return c.unit; const it=CAT_BY_ID[k]; return it?it.unit:""; };
const phList=k=>(PH||[]).filter(x=>x.key===k).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.createdAt||0)-(b.createdAt||0));
const phLast=k=>{ const l=phList(k); return l[l.length-1]||null; };
const phCur=c=>CUR_INFO[c]?c:"IQD";
const k_isFx=c=>c==="FX";
function phMoney(x){ const fp=fxPairOf(x.key); return fp?fxFmt(x.price)+" "+fp[1]:moneyReal(phCur(x.cur),x.price); }
function phChange(k){ const l=phList(k); if(l.length<2) return null; const a=l[l.length-2], b=l[l.length-1]; if(!fxPairOf(a.key)&&phCur(a.cur)!==phCur(b.cur)) return null; return num(a.price)?(num(b.price)-num(a.price))/num(a.price)*100:null; }
function chgChip(p){ if(p==null) return ""; const up=p>0.05, dn=p<-0.05; return "<span class='chip "+(up?"warn":dn?"ok":"muted")+" num'>"+(up?"▲ +":dn?"▼ ":"")+fmt(p,1)+"%</span>"; }
/* single-series line: 2px stroke, recessive grid, last value labelled, hover tooltip on each point */
function phSpark(k){ const l=phList(k).slice(-12); if(l.length<2) return "<span class='muted small'>—</span>"; const v=l.map(x=>num(x.price)); const mn=Math.min(...v), mx=Math.max(...v), W=96, H=26, pad=3;
  const X=i=>pad+i*(W-2*pad)/(l.length-1), Y=y=>mx===mn?H/2:H-pad-(y-mn)/(mx-mn)*(H-2*pad);
  return "<svg class='ph-spark' viewBox='0 0 "+W+" "+H+"' width='"+W+"' height='"+H+"' aria-hidden='true'><polyline fill='none' stroke='currentColor' stroke-width='2' stroke-linejoin='round' stroke-linecap='round' points='"+v.map((y,i)=>X(i).toFixed(1)+","+Y(y).toFixed(1)).join(" ")+"'/><circle cx='"+X(l.length-1).toFixed(1)+"' cy='"+Y(v[v.length-1]).toFixed(1)+"' r='3' fill='currentColor'/></svg>"; }
function phChart(k){ const l=phList(k); if(!l.length) return "<p class='hint'>"+h(T("No prices recorded yet."))+"</p>";
  const W=640,H=230,L=64,R=16,Tp=14,B=30; const v=l.map(x=>num(x.price)); let mn=Math.min(...v), mx=Math.max(...v); if(mn===mx){ mn=mn*0.95; mx=mx*1.05||1; }
  const raw=(mx-mn)/4, mag=Math.pow(10,Math.floor(Math.log10(raw||1))), st=[1,2,2.5,5,10].map(x=>x*mag).find(x=>x>=raw)||10*mag; mn=Math.max(0,Math.floor(mn/st)*st); mx=Math.ceil(mx/st)*st; if(mx===mn) mx=mn+st; const NT=Math.round((mx-mn)/st);
  const t0=dayN(l[0].date), t1=dayN(l[l.length-1].date), span=Math.max(1,t1-t0);
  const X=x=>L+(l.length===1?(W-L-R)/2:(dayN(x.date)-t0)/span*(W-L-R)), Y=y=>Tp+(1-(y-mn)/(mx-mn))*(H-Tp-B);
  const fmtY=y=>fxPairOf(k)?fxFmt(y):fmt(y,CUR_INFO[phCur(l[0].cur)].dec);
  let g=""; for(let i=0;i<=NT;i++){ const y=mn+st*i; g+="<line x1='"+L+"' x2='"+(W-R)+"' y1='"+Y(y).toFixed(1)+"' y2='"+Y(y).toFixed(1)+"' class='ph-grid'/><text x='"+(L-8)+"' y='"+(Y(y)+4).toFixed(1)+"' text-anchor='end' class='ph-ax'>"+fmtY(y)+"</text>"; }
  const pts=l.map(x=>X(x).toFixed(1)+","+Y(num(x.price)).toFixed(1)).join(" "); const last=l[l.length-1];
  return "<div class='ph-chart'><svg viewBox='0 0 "+W+" "+H+"' role='img' aria-label='"+h(phName(k))+"'>"+g+
    "<text x='"+L+"' y='"+(H-8)+"' class='ph-ax'>"+h(fmtDate(Date.parse(l[0].date)))+"</text>"+(l.length>1?"<text x='"+(W-R)+"' y='"+(H-8)+"' text-anchor='end' class='ph-ax'>"+h(fmtDate(Date.parse(last.date)))+"</text>":"")+
    "<line class='ph-cross' x1='0' x2='0' y1='"+Tp+"' y2='"+(H-B)+"' hidden/>"+
    (l.length>1?"<polyline points='"+pts+"' class='ph-line'/>":"")+l.map((x,i)=>"<circle cx='"+X(x).toFixed(1)+"' cy='"+Y(num(x.price)).toFixed(1)+"' r='4' class='ph-dot' data-i='"+i+"'/>").join("")+
    "<text x='"+Math.min(W-R,X(last)).toFixed(1)+"' y='"+(Y(num(last.price))-10).toFixed(1)+"' text-anchor='end' class='ph-lab'>"+h(phMoney(last))+"</text>"+
    l.map((x,i)=>"<rect class='ph-hit' data-i='"+i+"' x='"+(X(x)-14).toFixed(1)+"' y='"+Tp+"' width='28' height='"+(H-Tp-B)+"'/>").join("")+"</svg><div class='ph-tip' hidden></div></div>"; }
function bindChart(box,k){ const l=phList(k); const tip=box.querySelector(".ph-tip"), cr=box.querySelector(".ph-cross"), svg=box.querySelector(".ph-chart svg"); if(!tip||!svg) return;
  const show=i=>{ const x=l[i]; const c=svg.querySelector(".ph-dot[data-i='"+i+"']"); if(!x||!c) return; const cx=+c.getAttribute("cx"); cr.setAttribute("x1",cx); cr.setAttribute("x2",cx); cr.hidden=false;
    svg.querySelectorAll(".ph-dot").forEach(d=>d.classList.toggle("on",d===c));
    tip.innerHTML="<b class='num'>"+h(phMoney(x))+"</b><span>"+h(fmtDate(Date.parse(x.date)))+"</span>"+(x.supplier?"<span class='muted'>"+h(x.supplier)+"</span>":""); tip.hidden=false;
    const r=svg.getBoundingClientRect(), s=r.width/640; tip.style.left=Math.max(4,Math.min(r.width-150,cx*s-70))+"px"; tip.style.top=Math.max(0,(+c.getAttribute("cy"))*s-64)+"px"; };
  const hide=()=>{ tip.hidden=true; cr.hidden=true; svg.querySelectorAll(".ph-dot.on").forEach(d=>d.classList.remove("on")); };
  svg.querySelectorAll(".ph-hit").forEach(r=>{ r.addEventListener("mouseenter",()=>show(+r.dataset.i)); r.addEventListener("click",()=>show(+r.dataset.i)); }); svg.addEventListener("mouseleave",hide); }
function renderTrack(){
  if(!PH){ loadPH().then(()=>{ if(tab==="rates"&&rateView==="track") render(); }); return "<div class='loading'><div class='spinner'></div> "+h(T("Loading…"))+"</div>"; }
  const ed=!adminViewing&&!sharedMode;
  let s="<div class='toolbar'><p class='hint grow'>"+h(T("Write down market prices whenever you get a quote or buy — steel, cement, blocks, the dollar rate. You see which way prices are moving, and can re-price a bill to the latest prices before you send a tender."))+"</p>"+
    (ed?"<button class='btn' data-act='phRecord'>＋ "+h(T("Record today's prices"))+"</button><button class='btn ghost' data-act='phWatch'>"+h(T("Watch another item"))+"</button>":"")+"</div>";
  if(P&&canWrite&&!sharedMode) s+="<div class='card ph-rep'><div><h3>"+h(T("Re-price this bill"))+"</h3><p class='hint'>"+h(T("Puts the latest recorded prices into “{0}” and shows how much the bill goes up or down before you confirm.").replace("{0}",P.name))+"</p></div><button class='btn' data-act='phReprice'>"+h(T("Compare and re-price"))+"</button></div>";
  s+="<div class='card'><div class='tbl-wrap'><table class='ph-tbl'><thead><tr><th>"+h(T("Item"))+"</th><th>"+h(T("Unit"))+"</th><th class='r'>"+h(T("Latest price"))+"</th><th>"+h(T("Change"))+"</th><th>"+h(T("Trend"))+"</th><th></th></tr></thead><tbody>"+
    WATCH.keys.map(k=>{ const x=phLast(k); return "<tr><td><button class='lnk' data-act='phHist' data-k='"+h(k)+"'>"+h(phName(k))+"</button></td><td class='muted'>"+h(T(phUnit(k)))+"</td><td class='r'>"+(x?"<b class='num'>"+h(phMoney(x))+"</b><div class='muted small'>"+h(fmtDate(Date.parse(x.date)))+(x.supplier?" · "+h(x.supplier):"")+"</div>":"<span class='muted'>—</span>")+"</td><td>"+chgChip(phChange(k))+"</td><td class='ph-tr'>"+phSpark(k)+"</td><td class='r'>"+(ed?"<button class='icon-btn' data-act='phUnwatch' data-k='"+h(k)+"' aria-label='"+h(T("Stop watching"))+"' title='"+h(T("Stop watching"))+"'>×</button>":"")+"</td></tr>"; }).join("")+"</tbody></table></div></div>";
  const other=[...new Set((PH||[]).map(x=>x.key))].filter(k=>WATCH.keys.indexOf(k)<0);
  if(other.length) s+="<p class='hint'>"+h(T("Prices also recorded from the rate library for {0} other items.").replace("{0}",other.length))+(ed?" <button class='lnk' data-act='phWatchAll'>"+h(T("Show them here"))+"</button>":"")+"</p>";
  return s;
}
function phRecord(){
  const rows=WATCH.keys.map(k=>{ const x=phLast(k); const c=x?phCur(x.cur):(P?curOf(curCode()):"IQD");
    return "<div class='ph-in'><label><span>"+h(phName(k))+"</span><em class='muted small'>"+h(T("per"))+" "+h(T(phUnit(k)))+(x?" · "+h(T("last"))+" "+h(phMoney(x)):"")+"</em></label><span class='cur-pair'><input type='number' step='any' min='0' class='num' data-pk='"+h(k)+"' placeholder='"+(x?h(x.price):"")+"'>"+(fxPairOf(k)?"<span class='muted small notr'>"+fxPairOf(k)[1]+"</span>":"<select class='notr' data-pc='"+h(k)+"'>"+CUR_ORDER.map(o=>"<option"+(c===o?" selected":"")+">"+o+"</option>").join("")+"</select>")+"</span></div>"; }).join("");
  const body="<div class='row-fields'><label class='fld w-sm'><span>"+h(T("Date"))+"</span><input type='date' id='phDate' value='"+today_()+"'></label><label class='fld'><span>"+h(T("Supplier / source (optional)"))+"</span><input id='phSup' placeholder='"+h(T("e.g. Erbil steel market"))+"'></label></div><p class='hint'>"+h(T("Fill only the prices you have today. Empty rows are skipped."))+"</p><div class='ph-ins'>"+rows+"</div>";
  const m=modalShell(T("Record today's prices"),body,{ok:T("Save"),wide:true}); const $=q=>m.box.querySelector(q); m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  const f=m.box.querySelector("[data-pk]"); if(f) f.focus();
  $("[data-ok]").onclick=()=>{ const date=$("#phDate").value||today_(), sup=$("#phSup").value.trim(); const recs=[];
    m.box.querySelectorAll("[data-pk]").forEach(el=>{ const v=num(el.value); if(!(v>0)) return; const k=el.dataset.pk; const cs=m.box.querySelector("[data-pc='"+k+"']"); recs.push({key:k,name:phName(k),unit:phUnit(k),price:v,cur:fxPairOf(k)?fxPairOf(k)[1]:phCur(cs?cs.value:"IQD"),date,supplier:sup,by:profile?profile.username:"",createdAt:Date.now()}); });
    if(!recs.length) return toast(T("Enter at least one price"));
    m.close(); guard(async()=>{ for(const r of recs){ const d=await db.collection(SPACE()+"/ph").add(r); PH.push(Object.assign({id:d.id},r)); } render(); toast(T("{0} prices saved").replace("{0}",recs.length)); }); };
}
function phWatch(){
  const opts=CATALOG.filter(c=>WATCH.keys.indexOf(c.id)<0).map(c=>"<option value='"+h(c.id)+"'>"+h(T(c.name))+" ("+h(T(c.unit))+")</option>").join("");
  const body="<label class='fld'><span>"+h(T("Item from the catalog"))+"</span><select id='pwSel'><option value=''>— "+h(T("or type your own below"))+" —</option>"+opts+"</select></label><div class='row-fields'><label class='fld'><span>"+h(T("Your own item"))+"</span><input id='pwName' placeholder='"+h(T("e.g. Steel 16 mm (per ton)"))+"'></label><label class='fld w-sm'><span>"+h(T("Unit"))+"</span><input id='pwUnit' placeholder='ton'></label></div><p class='hint'>"+h(T("Catalog items can re-price your bills. Your own items are for watching the market only."))+"</p>";
  const m=modalShell(T("Watch another item"),body,{ok:T("Add")}); const $=q=>m.box.querySelector(q); m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  $("[data-ok]").onclick=()=>{ let k=$("#pwSel").value; const nm=$("#pwName").value.trim(); if(!k&&!nm) return toast(T("Pick an item or type a name"));
    if(!k){ k="c_"+nm.toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g,"_").slice(0,30)+"_"+Date.now().toString(36).slice(-3); WATCH.custom=WATCH.custom||{}; WATCH.custom[k]={name:nm,unit:$("#pwUnit").value.trim()||"No."}; }
    if(WATCH.keys.indexOf(k)<0) WATCH.keys.push(k); m.close(); guard(async()=>{ await saveWatch(); render(); }); };
}
function phHist(k){
  const l=phList(k).slice().reverse(); const ed=!adminViewing&&!sharedMode;
  const body=phChart(k)+"<div class='tbl-wrap'><table><thead><tr><th>"+h(T("Date"))+"</th><th class='r'>"+h(T("Price"))+"</th><th>"+h(T("Supplier / source"))+"</th><th></th></tr></thead><tbody>"+l.map(x=>"<tr><td class='num'>"+h(fmtDate(Date.parse(x.date)))+"</td><td class='r num'>"+h(phMoney(x))+"</td><td>"+h(x.supplier||(x.src==="lib"?T("Rate library"):""))+"</td><td class='r'>"+(ed?"<button class='icon-btn' data-phdel='"+h(x.id)+"' aria-label='"+h(T("Delete"))+"'>×</button>":"")+"</td></tr>").join("")+"</tbody></table></div>";
  const m=modalShell(phName(k)+" — "+T("per")+" "+T(phUnit(k)),body,{ok:T("Close"),wide:true,cancel:false}); m.box.querySelectorAll("[data-x],[data-ok]").forEach(b=>b.onclick=m.close); bindChart(m.box,k);
  m.box.querySelectorAll("[data-phdel]").forEach(b=>b.onclick=()=>guard(async()=>{ const id=b.dataset.phdel; await db.doc(SPACE()+"/ph/"+id).delete(); PH=PH.filter(x=>x.id!==id); m.close(); render(); phHist(k); }));
}
/* ---- re-price a bill ---- */
function repriceRows(){ const out=[];
  items.forEach(li=>{ if(!li.itemId) return; const x=phLast(li.itemId); if(!x) return; const oc=liCur(li), nc=slotOf(phCur(x.cur)), ou=num(li.unitCost), nu=num(x.price); if(!nc) return; if(oc===nc&&Math.abs(ou-nu)<1e-9) return;
    const g=liGross(li)*liMult(li); out.push({li,name:li.item||phName(li.itemId),unit:li.unit||phUnit(li.itemId),g,oc,nc,ou,nu,before:pOf(g*ou,oc),after:pOf(g*nu,nc),date:x.date}); });
  return out; }
function phReprice(){
  if(!P) return; const rows=repriceRows(); const fx=phLast(FXK(cursNow()[1],cursNow()[0])); const fxNew=fx&&Math.abs(num(fx.price)-fxRate())>fxRate()*0.0005?num(fx.price):0;
  if(!rows.length&&!fxNew) return openModal({title:T("Re-price this bill"),ok:T("OK"),message:"<p>"+h(T("Nothing to change: the bill already uses the latest recorded prices, or none of its items have a recorded price yet. Record prices for catalog items (for example rebar, sand, gravel) or set them in the rate library."))+"</p>"});
  const b=rows.reduce((a,r)=>pAdd(a,r.before),pZ()), a=rows.reduce((a,r)=>pAdd(a,r.after),pZ()); const diff=pAdd(a,pMul(b,-1));
  const direct=pots(()=>items.reduce((s,li)=>s+liTotal(li),0)); const pct=(()=>{ const d=pv(diff), t=pv(direct); return t?d/t*100:0; })();
  const body="<div class='sum-strip'><div><span>"+h(T("Materials now"))+"</span><b class='num'>"+fmtPair(b)+"</b></div><div><span>"+h(T("At latest prices"))+"</span><b class='num'>"+fmtPair(a)+"</b></div><div><span>"+h(T("Difference"))+"</span><b class='num "+(pv(diff)>0?"warn-t":"")+"'>"+(pv(diff)>0?"+ ":"")+fmtPair(diff)+"</b><em>"+(pct>0?"+":"")+fmt(pct,1)+"% "+h(T("of direct cost"))+"</em></div></div>"+
    (rows.length?"<div class='tbl-wrap'><table><thead><tr><th>"+h(T("Item"))+"</th><th class='r'>"+h(T("Quantity"))+"</th><th class='r'>"+h(T("Rate now"))+"</th><th class='r'>"+h(T("Latest price"))+"</th><th class='r'>"+h(T("Change"))+"</th></tr></thead><tbody>"+rows.map(r=>{ const ch=r.oc===r.nc&&r.ou?(r.nu-r.ou)/r.ou*100:null; return "<tr><td>"+h(T(r.name))+"</td><td class='r num'>"+fmt(r.g,1)+" "+h(T(r.unit))+"</td><td class='r num'>"+h(moneyIn(r.oc,r.ou))+"</td><td class='r num'>"+h(moneyIn(r.nc,r.nu))+"<div class='muted small'>"+h(fmtDate(Date.parse(r.date)))+"</div></td><td class='r'>"+chgChip(ch)+"</td></tr>"; }).join("")+"</tbody></table></div>":"")+
    (fxNew?"<label class='chk'><input type='checkbox' id='rpFx' checked> "+h(T("Also change the project's exchange rate from {0} to {1}").replace("{0}","1 "+curOf("USD")+" = "+fxFmt(fxRate())+" "+curOf("IQD")).replace("{1}",fxFmt(fxNew)+" "+curOf("IQD")))+"</label>":"")+
    "<label class='chk'><input type='checkbox' id='rpVer' checked> "+h(T("Save the current prices as a version first, so you can compare"))+"</label>"+
    (rows.length?"<label class='chk'><input type='checkbox' id='rpLib' checked> "+h(T("Also update these rates in my rate library"))+"</label>":"")+
    "<p class='hint'>"+h(T("Only material rates change. Labour rates and quantities stay the same."))+"</p>";
  const m=modalShell(T("Re-price this bill"),body,{ok:T(!rows.length?"Apply":rows.length===1?"Re-price 1 item":"Re-price {0} items").replace("{0}",rows.length),wide:true}); const $=q=>m.box.querySelector(q); m.box.querySelectorAll("[data-x]").forEach(x=>x.onclick=m.close);
  $("[data-ok]").onclick=()=>{ const doFx=fxNew&&$("#rpFx")&&$("#rpFx").checked, ver=$("#rpVer").checked, lb=$("#rpLib")&&$("#rpLib").checked; m.close();
    guard(async()=>{ if(ver){ const snap=snapshotNow(); snap.name=T("Before re-pricing")+" "+today_(); snap.createdAt=Date.now(); snap.by=profile?profile.username:""; const ref=await pcol("versions").add(snap); versions.unshift(Object.assign({id:ref.id},snap)); }
      for(const r of rows){ r.li.unitCost=r.nu; r.li.cur=r.nc; await pdoc("lineItems",r.li.id).update({unitCost:r.nu,cur:r.nc}); if(lb){ const g=libNative(r.li.itemId); await __saveLib(r.li.itemId,r.nu,g?g.lab:num(r.li.labourRate),r.nc,g?g.labCur:liLabCur(r.li)); } }
      if(doFx){ P.fx=fxNew; P.fxAt=Date.now(); await touch({fx:fxNew,fxAt:P.fxAt}); }
      await refreshTotals(); logAct("Re-priced bill",rows.length+" "+T("items")+(doFx?" · fx "+fxNew:"")); render(); toast(T("Bill re-priced: {0} items").replace("{0}",rows.length)); }); };
}
/* the rate library records every material price change in the tracker */
const __saveLib=saveLibRate;
saveLibRate=async function(itemId,mat,lab,cc,lc){ const old=libNative(itemId); await __saveLib(itemId,mat,lab,cc,lc);
  try{ const sl=cc==="IQD"||cc==="USD"?cc:curCode(); const c=curOf(sl); if(num(mat)>0&&(!old||num(old.mat)!==num(mat)||old.cur!==sl)){ await loadPH(); const it=CAT_BY_ID[itemId]; const r={key:itemId,name:it?it.name:itemId,unit:it?it.unit:"",price:num(mat),cur:c,date:today_(),src:"lib",by:profile?profile.username:"",createdAt:Date.now()};
    const same=PH.find(x=>x.key===itemId&&x.date===r.date&&x.src==="lib"); if(same){ await db.doc(SPACE()+"/ph/"+same.id).set(r); Object.assign(same,r); } else { const d=await db.collection(SPACE()+"/ph").add(r); PH.push(Object.assign({id:d.id},r)); } } }catch(e){ console.warn(e); } };
/* wiring: a third view in the Rate library tab */
{ const _rr=renderRates; renderRates=function(){ const s=_rr(); const tabs="<button class='"+(rateView==="track"?"on":"")+"' data-act='rateView' data-v='track'>"+h(T("Price tracker"))+"</button></div>";
  const i=s.indexOf("</div>"); const head=s.slice(0,i)+tabs; if(rateView==="track"){ return head.replace("class='on' data-act='rateView' data-v='prices'","class='' data-act='rateView' data-v='prices'")+renderTrack(); } return head+s.slice(i+6); }; }
{ const _lp=loadProfile; loadProfile=async function(){ PH=null; WATCH=null; return _lp.apply(this,arguments); }; }
Object.assign(ACT,{ phRecord:()=>phRecord(), phWatch:()=>phWatch(), phHist:d=>phHist(d.k), phReprice:()=>phReprice(),
  phUnwatch:async d=>{ WATCH.keys=WATCH.keys.filter(k=>k!==d.k); await saveWatch(); render(); },
  phWatchAll:async()=>{ [...new Set(PH.map(x=>x.key))].forEach(k=>{ if(WATCH.keys.indexOf(k)<0) WATCH.keys.push(k); }); await saveWatch(); render(); } });
["phRecord","phWatch","phHist","phUnwatch","phWatchAll"].forEach(a=>RO_ACTS.add(a));
