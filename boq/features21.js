/* ============================================================
   v29 — CURRENCIES, PART 2
   1. Rate library per currency: hints and a "fill from other
      currencies" step that converts only when you confirm.
   2. Exchange rates for any pair in the price tracker; a 30-day
      reminder on each project with one-click update.
   3. Convert a project to another pair of currencies.
   4. Combined company total in one chosen currency.
   ============================================================ */
const FX_DAYS=30;
const FXK=(b,a)=>(b==="USD"&&a==="IQD")?"fx":"fx_"+b+"_"+a;
function fxPairOf(k){ if(k==="fx") return ["USD","IQD"]; const m=/^fx_([A-Z]{3})_([A-Z]{3})$/.exec(String(k||"")); return m&&CUR_INFO[m[1]]&&CUR_INFO[m[2]]?[m[1],m[2]]:null; }
async function ensurePH(){ if(!PH) await loadPH(); }
const lsGet=k=>{ try{ return localStorage.getItem(k)||""; }catch(e){ return ""; } };
const lsSet=(k,v)=>{ try{ if(v) localStorage.setItem(k,v); else localStorage.removeItem(k); }catch(e){} };
// "1 USD = 1,310 IQD": always shows the stronger currency as the 1
function fxText(a,b,r){ r=num(r); if(!(r>0)) return ""; return CUR_ORDER.indexOf(a)<CUR_ORDER.indexOf(b)?"1 "+b+" = "+fxFmt(1/r)+" "+a:"1 "+a+" = "+fxFmt(r)+" "+b; }
// an input for "1 from = r to", written the natural way round; reading it back gives r
function rateRow(attr,c,to,r,approx){ const inv=CUR_ORDER.indexOf(c)<CUR_ORDER.indexOf(to), v=+(inv?1/r:r).toPrecision(6);
  return "<span class='rr-in' dir='ltr'><span class='notr'>1 "+(inv?to:c)+" =</span><input type='number' step='any' "+attr+"='"+c+"'"+(inv?" data-inv='1'":"")+" value='"+h(v)+"'><span class='notr'>"+(inv?c:to)+"</span></span>"+(approx?"<span class='chip warn'>"+h(T("approximate"))+"</span>":""); }
function rateRead(el){ const v=num(el&&el.value); return el&&el.dataset.inv?(v>0?1/v:0):v; }
/* every exchange rate we know: the price tracker, then each project's own rate */
function rateEdges(){ const E=[];
  (PH||[]).forEach(x=>{ const fp=fxPairOf(x.key); if(fp&&num(x.price)>0) E.push({b:fp[0],a:fp[1],r:num(x.price),at:Date.parse(x.date+"T12:00:00")||num(x.createdAt),src:T("Price tracker")}); });
  (projects||[]).forEach(p=>{ if(num(p.fx)>0&&!(P&&p.id===P.id)){ const cs=projCurs(p); E.push({b:cs[1],a:cs[0],r:num(p.fx),at:num(p.fxAt)||num(p.updatedAt),src:p.name||""}); } });
  if(P&&num(P.fx)>0){ const cs=cursNow(); E.push({b:cs[1],a:cs[0],r:fxRate(),at:num(P.fxAt)||Date.now(),src:P.name||""}); }
  return E; }
// 1 from = r to. Direct rate first, then through another currency, else an approximate built-in rate
function rateBetween(from,to){ if(from===to) return {r:1,approx:false};
  const E=rateEdges(); const best=(x,y)=>{ let e=null; E.forEach(k=>{ let r=null; if(k.b===x&&k.a===y) r=k.r; else if(k.b===y&&k.a===x) r=1/k.r; if(r!=null&&(!e||k.at>e.at)) e={r,at:k.at}; }); return e; };
  const d=best(from,to); if(d) return {r:d.r,approx:false};
  for(const m of ["USD"].concat(CUR_ORDER.filter(c=>c!=="USD"))){ if(m===from||m===to) continue; const a=best(from,m), b=best(m,to); if(a&&b) return {r:a.r*b.r,approx:false}; }
  return {r:CUR_PER_USD[to]/CUR_PER_USD[from],approx:true}; }
async function phAuto(key,price,cur,src){ try{ await ensurePH(); const it=CAT_BY_ID[key]; const fp=fxPairOf(key);
  const r={key,name:fp?"1 "+fp[0]+" = … "+fp[1]:(it?it.name:key),unit:fp?fp[1]:(it?it.unit:""),price:num(price),cur,date:today_(),src,by:profile?profile.username:"",createdAt:Date.now()};
  const same=PH.find(x=>x.key===key&&x.date===r.date&&x.src===src);
  if(same){ await db.doc(SPACE()+"/ph/"+same.id).set(r); Object.assign(same,r); } else { const d=await db.collection(SPACE()+"/ph").add(r); PH.push(Object.assign({id:d.id},r)); }
  if(fp) await ensureFxWatch(); }catch(e){ console.warn(e); } }
// the price tracker watches the exchange rate of every pair your projects use
async function ensureFxWatch(){ await ensurePH(); const want=[]; const add=cs=>{ const k=FXK(cs[1],cs[0]); if(want.indexOf(k)<0) want.push(k); };
  (projects||[]).forEach(p=>add(projCurs(p))); if(P) add(cursNow());
  let ch=false; want.forEach(k=>{ if(WATCH.keys.indexOf(k)<0){ WATCH.keys.splice(WATCH.keys.filter(x=>fxPairOf(x)).length,0,k); ch=true; } });
  if(ch) await saveWatch().catch(()=>{}); return ch; }
{ const _rt=renderTrack; renderTrack=function(){ if(PH&&!renderTrack.__w){ renderTrack.__w=true; ensureFxWatch().then(ch=>{ if(ch&&tab==="rates") render(); }); } return _rt(); }; }

/* ---------- 1. rate library per currency ---------- */
function prefCur(list){ const main=curOf(curCode()); return list.slice().sort((a,b)=>(rateBetween(a[0],main).approx?1:0)-(rateBetween(b[0],main).approx?1:0)||(a[0]==="USD"?-1:b[0]==="USD"?1:0))[0]; }
// in the add-material form: a price saved in another currency, converted only if you press Use
function matLibHint(box,o){ const el=box.querySelector("#mLibHint"); if(!el) return;
  if(!o||(!o.mat.length&&!o.lab.length)){ el.hidden=true; el.innerHTML=""; return; }
  ensurePH().then(()=>{ if(!box.isConnected) return; const main=curOf(curCode()), slot=curCode();
    const m=o.mat.length?prefCur(o.mat):null, l=o.lab.length?prefCur(o.lab):null; const rm=m?rateBetween(m[0],main):null, rl=l?rateBetween(l[0],main):null;
    const dec=CUR_INFO[main].dec, rnd=v=>dec?r2(v):Math.round(v); const cm=m?rnd(m[1]*rm.r):null, cl=l?rnd(l[1]*rl.r):null; const approx=!!((rm&&rm.approx)||(rl&&rl.approx));
    el.innerHTML="<span>💱 "+h(T("Saved in another currency"))+": <b class='notr'>"+[m?moneyReal(m[0],m[1])+" "+T("material"):"",l?moneyReal(l[0],l[1])+" "+T("labour"):""].filter(Boolean).map(h).join(" · ")+"</b></span>"+
      "<button type='button' class='btn small ghost' data-uselib>"+h(T("Use"))+" <span class='notr'>"+(approx?"≈ ":"")+h([cm!=null?moneyReal(main,cm):"",cl!=null?moneyReal(main,cl)+" "+T("labour"):""].filter(Boolean).join(" · "))+"</span></button>"+
      "<span class='muted small'>"+h(approx?T("Approximate rate — check it, or record today's rate in the Price tracker."):[m?fxText(m[0],main,rm.r):"",l&&(!m||l[0]!==m[0])?fxText(l[0],main,rl.r):""].filter(Boolean).join(" · "))+"</span>";
    el.hidden=false;
    el.querySelector("[data-uselib]").onclick=()=>{ const q=s=>box.querySelector(s);
      if(cm!=null){ q("#mRate").value=cm; q("#mCur").value=slot; } if(cl!=null){ q("#mLab").value=cl; q("#mLabCur").value=slot; }
      el.hidden=true; q("#mRate").dispatchEvent(new Event("input")); q("#mCur").dispatchEvent(new Event("change")); };
  }); }
// rate library: one input per currency
CHG.libSet=async el=>{ const id=el.dataset.id, k=el.dataset.k, c=el.dataset.c; if(!CUR_INFO[c]||(k!=="mat"&&k!=="lab")) return; const v=num(el.value);
  const e=lib[id]||(lib[id]={mat:{},lab:{}}); e.mat=e.mat||{}; e.lab=e.lab||{}; const before=num(e[k][c]);
  if(v>0) e[k][c]=v; else delete e[k][c]; await libWrite(id); if(k==="mat"&&v>0&&v!==before) phAuto(id,v,c,"lib"); toast(T("Rate saved")); };
// prices saved only in other currencies → this project's main currency, after you check the rates
async function libFillModal(ids,afterSave){
  await ensurePH(); const cs=cursNow(), main=curOf(curCode());
  const cand=[...new Set(ids||Object.keys(lib))].map(id=>{ const o=libOther(id); if(!o) return null; const e=lib[id]||{};
    const needM=!cs.some(c=>e.mat&&e.mat[c]!=null), needL=!cs.some(c=>e.lab&&e.lab[c]!=null);
    const pm=needM&&o.mat.length?prefCur(o.mat):null, pl=needL&&o.lab.length?prefCur(o.lab):null; return pm||pl?{id,pm,pl}:null; }).filter(Boolean);
  if(!cand.length){ if(!ids) toast(T("Nothing to fill: every price you saved is already in this project's currencies.")); return; }
  const srcs=[...new Set(cand.flatMap(x=>[x.pm&&x.pm[0],x.pl&&x.pl[0]].filter(Boolean)))]; const R={}; srcs.forEach(c=>{ R[c]=rateBetween(c,main); });
  const dec=CUR_INFO[main].dec, rnd=v=>dec?r2(v):Math.round(v);
  const body="<p class='hint'>"+h(T("These items have library prices only in other currencies. Check the exchange rates, untick anything you don't want, then save — the converted prices are added to your library in {0}. Nothing changes until you press Save.").replace("{0}",main))+"</p>"+
    "<div class='cc-map'>"+srcs.map(c=>"<div class='cc-row'>"+rateRow("data-lfr",c,main,R[c].r,R[c].approx)+"</div>").join("")+"</div>"+
    "<div class='tbl-wrap'><table class='lf-tbl'><thead><tr><th><input type='checkbox' id='lfAll' checked aria-label='"+h(T("All"))+"'></th><th>"+h(T("Item"))+"</th><th class='r'>"+h(T("Saved"))+"</th><th class='r'>"+h(T("Converted to"))+" <span class='notr'>"+main+"</span></th></tr></thead><tbody>"+
    cand.map((x,i)=>{ const it=CAT_BY_ID[x.id]; return "<tr><td><input type='checkbox' data-lfi='"+i+"' checked></td><td>"+h(T(it?it.name:x.id))+"</td><td class='r num notr'>"+[x.pm?moneyReal(x.pm[0],x.pm[1]):"",x.pl?moneyReal(x.pl[0],x.pl[1])+" "+T("labour"):""].filter(Boolean).map(h).join("<br>")+"</td><td class='r num notr' data-lfo='"+i+"'></td></tr>"; }).join("")+"</tbody></table></div>";
  const m=modalShell(T("Fill from other currencies"),body,{ok:T(afterSave?"Save and apply":"Save to my library"),wide:true}); const $=q=>m.box.querySelector(q);
  const rate=c=>rateRead($("[data-lfr='"+c+"']"));
  const paint=()=>cand.forEach((x,i)=>{ const out=[]; if(x.pm) out.push(moneyReal(main,rnd(x.pm[1]*rate(x.pm[0])))); if(x.pl) out.push(moneyReal(main,rnd(x.pl[1]*rate(x.pl[0])))+" "+T("labour")); $("[data-lfo='"+i+"']").innerHTML=out.map(h).join("<br>"); });
  m.box.querySelectorAll("[data-lfr]").forEach(el=>el.addEventListener("input",paint)); paint();
  $("#lfAll").onchange=e=>m.box.querySelectorAll("[data-lfi]").forEach(b=>b.checked=e.target.checked);
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  $("[data-ok]").onclick=()=>{ if(srcs.some(c=>!(rate(c)>0))) return toast(T("Enter every exchange rate")); const pick=cand.filter((x,i)=>$("[data-lfi='"+i+"']").checked); if(!pick.length) return toast(T("Tick at least one item"));
    m.close(); guard(async()=>{ for(const x of pick){ const e=lib[x.id]||(lib[x.id]={mat:{},lab:{}}); e.mat=e.mat||{}; e.lab=e.lab||{};
        if(x.pm) e.mat[main]=rnd(x.pm[1]*rate(x.pm[0])); if(x.pl) e.lab[main]=rnd(x.pl[1]*rate(x.pl[0])); await libWrite(x.id); }
      srcs.forEach(c=>{ if(Math.abs(rate(c)-R[c].r)>R[c].r*0.0005){ const pr=CUR_ORDER.indexOf(c)<CUR_ORDER.indexOf(main)?[main,c,1/rate(c)]:[c,main,rate(c)]; phAuto(FXK(pr[0],pr[1]),pr[2],pr[1],"lib"); } });
      toast(T("{0} prices added to your library").replace("{0}",pick.length));
      if(afterSave) await afterSave(); else render(); }); };
}
{ const _ar=ACT.applyRates; ACT.applyRates=async(...a)=>{ await _ar(...a);
  const ids=[...new Set(items.map(li=>li.itemId).filter(id=>id&&id!=="custom"&&CAT_BY_ID[id]&&libOther(id)))];
  if(ids.length) await libFillModal(ids,()=>_ar(...a)); }; }

/* ---------- 2. exchange-rate reminder ---------- */
function fxAge(){ return P&&num(P.fxAt)?Math.floor((Date.now()-num(P.fxAt))/864e5):null; }
//@{full
const fxCanEdit=()=>!!P&&canWrite&&!sharedMode&&!adminViewing&&hasPerm("prices");
const convMay=()=>canManage()&&hasPerm("prices")&&hasPerm("boqEdit");
//@}
//@{boq
const fxCanEdit=()=>!!P&&canWrite&&!sharedMode&&!adminViewing;
const convMay=()=>baseCanWrite&&!sharedMode&&!adminViewing;
//@}
{ const _l=loadProjectData; loadProjectData=async function(){ await _l(); try{ if(P&&!P.fxAt&&fxCanEdit()){ P.fxAt=Date.now(); projDoc().update({fxAt:P.fxAt}).catch(()=>{}); } }catch(e){} }; }
async function fxUpdate(){ if(!P) return; await ensurePH(); const B=curOf("USD"), A=curOf("IQD"), cur=fxRate(); const last=phLast(FXK(B,A));
  const body="<p>"+h(T("Current rate"))+": <b class='num notr'>1 "+B+" = "+h(fxFmt(cur))+" "+A+"</b>"+(P.fxAt?" <span class='muted small'>· "+h(T("last updated"))+" "+h(fmtDate(P.fxAt))+"</span>":"")+"</p>"+
    (last&&Math.abs(num(last.price)-cur)>cur*0.0005?"<div class='fx-last'><span>"+h(T("Latest rate you recorded"))+": <b class='num notr'>1 "+B+" = "+h(fxFmt(last.price))+" "+A+"</b> <span class='muted small'>"+h(fmtDate(Date.parse(last.date))+(last.supplier?" · "+last.supplier:""))+"</span></span><button type='button' class='btn small ghost' id='fxUseLast'>"+h(T("Use it"))+"</button></div>":"")+
    "<label class='fld w-sm'><span>"+h(T("New rate"))+": <bdi class='notr' dir='ltr'>1 "+B+" = … "+A+"</bdi></span><input type='number' step='any' id='fxNewIn' value='"+h(cur)+"'></label>"+
    "<label class='chk'><input type='checkbox' id='fxRec' checked> "+h(T("Also record this rate in the price tracker"))+"</label>"+
    "<p class='hint'>"+h(T("Totals use the new rate from now on. Payments already recorded keep the rate entered with them. If the rate has not changed, just save it again so you are reminded in 30 days."))+"</p>";
  const m=modalShell(T("Update exchange rate"),body,{ok:T("Save rate")}); const $=q=>m.box.querySelector(q); m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  const ul=$("#fxUseLast"); if(ul) ul.onclick=()=>{ $("#fxNewIn").value=num(last.price); };
  $("#fxNewIn").focus(); $("#fxNewIn").select();
  $("[data-ok]").onclick=()=>{ const v=num($("#fxNewIn").value); if(!(v>0)) return toast(T("Enter the rate")); const rec=$("#fxRec").checked; m.close();
    guard(async()=>{ P.fx=v; P.fxAt=Date.now(); await touch({fx:v,fxAt:P.fxAt}); if(rec) await phAuto(FXK(B,A),v,A,"project"); logAct("Exchange rate",fxText(B,A,v)); await refreshTotals(); render(); toast(T("Exchange rate saved")); }); };
}
{ const _pf=CHG.projFx; CHG.projFx=async el=>{ const before=fxRate(); await _pf(el); const v=num(el.value);
  if(P&&v>0){ P.fxAt=Date.now(); projDoc().update({fxAt:P.fxAt}).catch(()=>{}); if(Math.abs(v-before)>1e-9) phAuto(FXK(curOf("USD"),curOf("IQD")),v,curOf("IQD"),"project"); render(); } }; }
{ const _ca=computeAlerts; computeAlerts=function(){ const A=_ca(); try{ if(P&&view==="project"&&fxCanEdit()){ const d=fxAge(); if(d!=null&&d>=FX_DAYS) A.push({lvl:"warn",t:T("Exchange rate not updated for {0} days").replace("{0}",d),d:fxText(curOf("USD"),curOf("IQD"),fxRate()),go:{tab}}); } }catch(e){} const o={bad:0,warn:1,info:2}; return A.sort((a,b)=>o[a.lvl]-o[b.lvl]); }; }
{ const _rp=renderProject; renderProject=function(){ let s=_rp(); try{
    if(P.convJob&&!sharedMode){ const b="<div class='fx-stale conv-bar' role='alert'><span>"+h(T(CONV_STOP))+"</span>"+(convMay()?"<button class='btn small' data-act='convFinish'>"+h(T("Finish it"))+"</button>":"")+"</div>", i=s.indexOf("<nav class='tabs'"); s=i>0?s.slice(0,i)+b+s.slice(i):b+s; }
    if(fxCanEdit()){ const d=fxAge(); if(d!=null&&d>=FX_DAYS){ const b="<div class='fx-stale' role='status'><span>⏰ "+h(T("The exchange rate {0} was last updated {1} days ago.").replace("{0}",fxText(curOf("USD"),curOf("IQD"),fxRate())).replace("{1}",d))+"</span><button class='btn small' data-act='fxUpdate'>"+h(T("Update rate"))+"</button></div>"; const i=s.indexOf("<nav class='tabs'"); s=i>0?s.slice(0,i)+b+s.slice(i):b+s; } }
//@{full
    if(fxCanEdit()&&canManage()&&seesAll()) s=s.replace("data-chg='projFx'></label>","data-chg='projFx'></label><button class='lnk small cur-chg' data-act='curConvert'>"+h(T("Change currencies…"))+"</button>");
//@}
//@{boq
    if(fxCanEdit()&&baseCanWrite) s=s.replace("data-chg='projFx'></label>","data-chg='projFx'></label><button class='lnk small cur-chg' data-act='curConvert'>"+h(T("Change currencies…"))+"</button>");
//@}
  }catch(e){} return s; }; }

/* ---------- 3. convert a project's currencies ---------- */
RO_ACTS.add("convFinish");
// what is converted, what stops it and what the window counts: all from the one list in money_core.js
const CONV_LABEL={lineItems:"Bill items",actuals:"Recorded costs",purchases:"Purchases",labourPay:"Labour payments",receipts:"Money received",expenses:"Expenses",workers:"Workers",advances:"Wage advances",wagePays:"Wage payments",subs:"Subcontractors",subPays:"Subcontractor payments",equip:"Equipment",equipLog:"Equipment log",quotes:"Supplier quotes",supPays:"Supplier payments",invoices:"Supplier invoices",pchecks:"Price checks",variations:"Variation orders",guar:"Guarantees",certs:"Payment certificates",_project:"Prices and wages of the project",
  contract:"Contract",versions:"Versions & comparison",rooms:"Rooms",floors:"Floors",units:"Apartments",diary:"Site diary",deliveries:"Deliveries",tasks:"Tasks",docs:"Documents",att:"Attendance",otasks:"Office tasks",meet:"Meetings",answers:"Client portal"};
const convName=c=>T(CONV_LABEL[c]||"Project"), CONV_STOP="A change of currencies was stopped before the end. Amounts are mixed until it is finished.";
const convWaits=()=>!navigator.onLine||OQ.length?T("Some changes are still waiting to be sent. Connect to the internet and wait until they are sent, then change the currencies."):"";
// every record of the project past the waiting list and the stored copies. D.bad = what gave no answer
async function convRead(){ const root=projRoot, D={bad:[]}, cols=[...new Set(Object.keys(MONEY).concat(BK_COLS))].filter(c=>c!=="_project"&&c!=="log"), get=async(c,f)=>{ try{ D[c]=await f(); }catch(e){ D.bad.push(c); D[c]=[]; } };
  await Promise.all(cols.map(c=>get(c,()=>rawGet(root+"/"+c))).concat(get("_project",async()=>{ const s=await withTO(rawWire().doc(root).get(),15000); if(!s.exists) throw new Error("project"); return [s.data()]; }),P.clientKey?get("answers",()=>rawGet("sh/"+P.clientKey+"/x/a")):[])); return D; }
// a sentence for the person, or "" = nothing stops it. base: the slot of entries that name no currency
function convUnread(D){ if(D.bad.length) return T("The app could not read: {0}. Nothing was changed. Try again with a good connection.").replace("{0}",[...new Set(D.bad.map(convName))].join(", "));
  const L=Object.keys(D).filter(c=>c!=="bad"&&c!=="answers").map(c=>{ const f=[...new Set(D[c].flatMap(d=>moneyUnknown(c,d)))]; return f.length?convName(c)+": "+f.slice(0,4).join(", "):""; }).filter(Boolean); return L.length?T("This project holds amounts this version cannot convert ({0}). Nothing was changed. Update the app and try again.").replace("{0}",L.join(" · ")):""; }
function convBlock(D,to,base){ const x=moneyBlock(D,cursNow(),to,base,voNow,ansFits); if(!x) return ""; const what=x.ipc!=null?T("IPC {0}").replace("{0}",x.ipc):"VO "+x.vo;
  return T("{0} is already issued in {1}. Issued papers stay exactly as they are, so this project keeps {1}. You can still change the other currency.").replace("{0}",x.client?T("{0}, approved by the client").replace("{0}",what):what).replace(/\{1\}/g,x.cur); }
async function backupOk(){ if(!downloadsCap) return false; try{ await downloadsCap.save(await backupFile()); return true; }catch(e){ return false; } }
/* What a payment was made for: the slot of that account, so that it keeps the value it was counted at there (moneyPatch). Undefined: for nothing that is owed.
   Payments are written before their accounts (CONV_FIRST): a stopped change finds the accounts of the rest as they were. */
//@{full
const convDebts=D=>mrPayables(D.purchases,D.invoices);
//@}
//@{boq
const convDebts=()=>[];
//@}
const CONV_FIRST=["receipts","supPays","subPays","advances","wagePays"];
function convAcc(D,base){ const by=c=>new Map((D[c]||[]).map(x=>[x.id,x])), W=by("workers"), S=by("subs"), B=by("purchases"), cur=x=>x&&(x.cur||base), oth=c=>c==="USD"?"IQD":"USD", L=convDebts(D);
  return (c,d)=>{ const own=cur(d); if(c==="receipts") return d.certId?oth(own):cur(W.get(d.workerId)); if(c==="supPays") return cur(L.find(x=>x.id===d.target))||d.forCur||own; if(c==="subPays") return cur(S.get(d.subId)); if(c==="advances"||c==="wagePays") return cur(W.get(d.workerId));
    if(c==="purchases") return d.pay==="later"?own:undefined; if(c==="invoices"){ const b=B.get(d.pid); return b&&b.pay!=="later"?undefined:own; } }; }
/* The change itself. The project keeps its old currencies and the order (convJob) until every record is written; each written record
   carries the number of the order (cj). So a change that was stopped can be finished, also by somebody else, and nothing is converted twice. */
async function convRun(job){ const p=P, root=projRoot, D=await convRead(), why=convUnread(D); if(P!==p) return; if(why) throw Object.assign(new Error(why),{say:why});
  const raw=rawWire(), put=(path,u)=>withTO(raw.doc(path).update(clone(u)),15000); let k=0; ugForget();   // what was done before cannot be taken back in other currencies
  for(const a of D.answers||[]) if(a.type==="vo"&&a.cur&&!a.curs) await put("sh/"+p.clientKey+"/x/a/"+a.id,{curs:job.from}).catch(()=>{});   // the client's answer keeps the currencies he answered in
  D.contract=moneyCon(D.contract,D.certs).sort((a,b)=>(a.id==="c1")-(b.id==="c1"));   // c1 last: it says in which currencies all its pieces are
  const con=D.contract[D.contract.length-1]; if(con&&con.cj!==job.id&&con.curs&&con.curs.join()!==job.from.join()) D.contract=[];
  const acc=convAcc(D,job.base); for(const c of [...new Set(CONV_FIRST.concat(Object.keys(MONEY)))]) if(c!=="_project") for(const d of D[c]){ if(d.cj===job.id) continue; const u=moneyPatch(c,d,job,acc(c,d)); if(!u) continue; await put(root+"/"+c+"/"+d.id,Object.assign(u,{cj:job.id})); if(++k%25===0) toast(T("Converting…")+" "+k); }
  const s=await withTO(raw.doc(root).get(),15000), now=s.exists?s.data():{}; k+=Object.keys(MONEY).reduce((a,c)=>a+(D[c]||[]).filter(d=>d.cj===job.id).length,0);
  if(!now.convJob||now.convJob.id!==job.id){ if(P===p) await convDone(job,0); return; }   // finished on another device meanwhile
  await put(root,Object.assign(moneyPatch("_project",now,job),{convJob:null,fxAt:Date.now(),updatedAt:Date.now()})); if(P===p) await convDone(job,k); }
async function convDone(job,k){ const keep=tab, pair=job.to.join(" + "); await openProject(P.id); const p=P; tab=keep; await refreshTotals(); render();
  if(k){ logAct("Changed currencies",job.from.join(" + ")+" → "+pair+" · "+k+" "+T("records")); await phAuto(FXK(job.to[1],job.to[0]),job.fx,job.to[0],"project"); } toast(T("Project converted to {0}").replace("{0}",pair));
  if(p.shareKey) publishShare().catch(()=>scheduleShareSync());
//@{full
  if(p.clientKey) try{ await publishClient(); if(P===p&&!(p.__clProg>=0)) throw new Error("client page"); }catch(e){ console.warn("client page",e); if(P===p) infoBox("Change this project's currencies",h(T("The project was converted, but the client page could not be updated. Open Client portal and press Update now."))); }
//@}
}
// it stopped: the page says so and nobody works with mixed amounts (canWrite, ACT and CHG in actions.js)
async function convGo(job){ const p=P; try{ await convRun(job); }catch(e){ console.warn("currencies",e); if(P!==p) return; if(P.convJob){ canWrite=false; render(); } infoBox("Change this project's currencies",h(e.say||T(P.convJob?CONV_STOP:ODD_SAVE))); } }
async function convFinish(){ if(!P||!P.convJob||!convMay()) return; const w=convWaits(); if(w) return infoBox("Change this project's currencies",h(w)); await convGo(P.convJob); }
//@{full
// every amount in the project changes, wages and money received too, and the backup file holds them all
async function curConvert(){ if(!P||!canManage()||!seesAll()) return; await ensurePH();
//@}
//@{boq
async function curConvert(){ if(!P||sharedMode||adminViewing||!baseCanWrite) return; await ensurePH();
//@}
  const p=P, oldCurs=cursNow().slice(), oldMain=curOf(curCode()), base=baseCur();
  const opt=sel=>CUR_ORDER.map(c=>"<option value='"+c+"'"+(c===sel?" selected":"")+">"+c+" — "+h(T(CUR_INFO[c].name))+"</option>").join("");
  const body="<p>"+h(T("Now"))+": <b class='notr'>"+oldCurs.join(" + ")+"</b> · <bdi class='notr' dir='ltr'>"+h(fxText(oldCurs[1],oldCurs[0],fxRate()))+"</bdi></p>"+
    "<div class='row-fields'><label class='fld'><span>"+h(T("Main currency"))+"</span><select id='ccA' class='notr'>"+opt(oldMain)+"</select></label><label class='fld'><span>"+h(T("Second currency"))+"</span><select id='ccB' class='notr'>"+opt(oldCurs[0]===oldMain?oldCurs[1]:oldCurs[0])+"</select></label><label class='fld w-sm'><span id='ccFxL'></span><input type='number' step='any' id='ccFx'></label></div>"+
    "<div id='ccStop'></div><div id='ccMap' class='cc-map'></div><p class='cc-count' id='ccCount'></p>"+
    "<label class='chk'><input type='checkbox' id='ccVer' checked> "+h(T("Save the bill as a version first"))+"</label>"+
    (downloadsCap?"<label class='chk'><input type='checkbox' id='ccBak' checked> "+h(T("Download a backup file first (all records, original amounts)"))+"</label>":"")+
//@{full
    "<p class='hint'>"+h(T("Money already received or paid in a currency you drop is converted too. When it becomes the currency that stays, each payment keeps the rate it was recorded with. Everything else, also a debt in the dropped currency and what was paid on it, uses the rate you enter. Keep the backup file if you may need the original amounts."))+" "+h(T("Do this when nobody else is working in this project."))+"</p>";
//@}
//@{boq
    "<p class='hint'>"+h(T("Every amount uses the rate you enter. Keep the backup file if you may need the original amounts."))+"</p>";
//@}
  const m=modalShell(T("Change this project's currencies"),body,{ok:T("Convert project"),wide:true}); const $=q=>m.box.querySelector(q); m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  let D=null, stop="";
  const pair=()=>{ const a=$("#ccA").value, b=$("#ccB").value; return a===b?null:curPair(a,b); };
  const paint=()=>{ const pr=pair(); const ok=$("[data-ok]"), why=stop||(D&&pr?convBlock(D,pr,base):""); $("#ccStop").innerHTML=why?"<div class='conv-stop' role='alert'>"+h(why)+"</div>":"";
    const none=()=>{ $("#ccCount").innerHTML=""; ok.disabled=true; };   // nothing to convert, nothing to count
    if(!pr){ $("#ccFxL").textContent=T("Choose two different currencies."); $("#ccMap").innerHTML=""; return none(); }
    if(pr.join()===oldCurs.join()){ $("#ccFxL").textContent="1 "+pr[1]+" = … "+pr[0]; $("#ccMap").innerHTML="<p class='hint'>"+h(T("These are the project's currencies already. To change only which one is the main currency, use the Main currency box."))+"</p>"; return none(); }
    ok.disabled=!D||!!why;
    if($("#ccFxL").dataset.pair!==pr.join()){ $("#ccFxL").dataset.pair=pr.join(); $("#ccFxL").textContent="1 "+pr[1]+" = … "+pr[0]; $("#ccFx").value=+rateBetween(pr[1],pr[0]).r.toPrecision(6); }
    const main=$("#ccA").value, drop=oldCurs.filter(c=>pr.indexOf(c)<0), next=c=>c===oldMain?main:pr.find(x=>x!==main&&oldCurs.indexOf(x)<0)||main;   // the currency that was just chosen takes the place of the one that goes
    const keep={}; m.box.querySelectorAll("[data-ccr]").forEach(el=>{ keep[el.dataset.ccr]={to:(m.box.querySelector("[data-cct='"+el.dataset.ccr+"']")||{}).value,r:rateRead(el)}; });
    $("#ccMap").innerHTML=drop.map(c=>{ const to=keep[c]&&pr.indexOf(keep[c].to)>=0?keep[c].to:next(c); const rb=rateBetween(c,to); const r=keep[c]&&keep[c].to===to?keep[c].r:+rb.r.toPrecision(6);
      return "<div class='cc-row'><span>"+h(T("Amounts in {0} become").replace("{0}",c))+"</span><select class='notr' data-cct='"+c+"'>"+pr.map(x=>"<option"+(x===to?" selected":"")+">"+x+"</option>").join("")+"</select>"+rateRow("data-ccr",c,to,num(r)||rb.r,rb.approx)+"</div>"; }).join("")+
      (pr.filter(c=>oldCurs.indexOf(c)>=0).length?"<p class='hint'>"+h(T("Amounts in {0} stay as they are.").replace("{0}",pr.filter(c=>oldCurs.indexOf(c)>=0).join(", ")))+"</p>":"");
    m.box.querySelectorAll("[data-cct]").forEach(s=>s.onchange=()=>{ const c=s.dataset.cct; const inp=m.box.querySelector("[data-ccr='"+c+"']"); inp.dataset.inv=""; inp.value=rateBetween(c,s.value).r; paint(); });
    if(!D&&!stop){ $("#ccCount").innerHTML="<span class='muted'>"+h(T("Counting…"))+"</span>"; return; }
    const counts=why?[]:Object.keys(MONEY).map(c=>[c,moneyDrops(c,D[c],oldCurs,pr,base)]).filter(x=>x[1]);
      $("#ccCount").innerHTML=why?"":counts.length?h(T("Converted to the new currencies"))+": "+counts.map(x=>"<b>"+x[1]+"</b> "+h(convName(x[0]))).join(" · "):"<span class='muted'>"+h(T("No amounts are recorded in the currencies you drop."))+"</span>"; };
  $("#ccA").onchange=paint; $("#ccB").onchange=paint; paint();
  const look=async()=>{ const w=convWaits()||(OQ.bad.some(o=>o.path===projRoot||o.path.indexOf(projRoot+"/")===0)?T("Some changes in this project could not be saved. Tap the connection badge, send them again or remove them, then change the currencies."):""); if(w) return {stop:w};   // sent again later, their amounts would be read in the new currencies
//@{full
    if(!P.__sloaded){ P.__sloaded=true; await Promise.all([loadSite(),loadVariations()]); } await conOld(true);   // an older project: its contract is stored first, so that it is known what the issued certificates stand on
//@}
    const L=await convRead(); return {stop:convUnread(L),D:L}; };
  look().catch(()=>({stop:T("The app could not read: {0}. Nothing was changed. Try again with a good connection.").replace("{0}",T("Project"))})).then(x=>{ stop=x.stop; D=stop?null:x.D; if(m.box.isConnected) paint(); });
  $("[data-ok]").onclick=()=>{ const pr=pair(); if(!pr||pr.join()===oldCurs.join()) return; const newFx=num($("#ccFx").value); if(!(newFx>0)) return toast(T("Enter the rate"));
    const map={}; for(const c of oldCurs.filter(x=>pr.indexOf(x)<0)){ const r=rateRead(m.box.querySelector("[data-ccr='"+c+"']")), to=m.box.querySelector("[data-cct='"+c+"']").value; if(!(r>0)) return toast(T("Enter every exchange rate")); map[c]={to,r}; }
    const main=$("#ccA").value, ver=$("#ccVer").checked, bak=$("#ccBak")&&$("#ccBak").checked; m.close();
    guard(async()=>{ const x=await look(), why=x.stop||convBlock(x.D,pr,base); if(P!==p) return; if(why) return infoBox("Change this project's currencies",h(why));   // read once more: somebody may have written since the window opened
      if(bak&&!await backupOk()) return toast(T("The backup was not saved, so nothing was converted."));
      if(ver){ const snap=snapshotNow(); snap.name=T("Before currency change")+" "+today_(); snap.createdAt=Date.now(); snap.by=profile?profile.username:""; await rawSet(projRoot+"/versions/"+oqId(),snap); }
      const job={id:oqId(),from:oldCurs,to:pr,map,fx:newFx,main,base,by:profile?profile.username:"",at:Date.now()}; await withTO(rawWire().doc(projRoot).update({convJob:job}),15000); if(P===p){ P.convJob=job; await convGo(job); } }); };
}

/* ---------- 4. combined company total ---------- */
//@{full
{ const _ov=overviewHtml; overviewHtml=function(){ let s=_ov(); if(!s) return s; try{
  const list=projects.filter(p=>(p.kind==="project"||p.kind==="teamref")&&!p.gone&&p.sum); if(!["contract","recv"].some(k=>list.some(p=>homeSees(p,k)))) return s;
  const pick=CUR_INFO[lsGet("babyCoCur")]?lsGet("babyCoCur"):""; let line;
  if(!pick) line="<div class='co-all off'><button class='lnk small' data-act='coAllOn'>"+h(T("Show a combined total in one currency"))+"</button></div>";
  else { if(PH==null&&!overviewHtml.__ph){ overviewHtml.__ph=true; loadPH().then(()=>{ if(view==="dashboard") render(); }).catch(()=>{}); }
    // each project at its own rate, so everybody reads the same figure; rateBetween only where the pair is not the project's own. used: rate text -> approximate
    const used=new Map(); const toT=(p,k)=>{ const mm=mOf(homePot(p,k),p); return Object.keys(mm).reduce((t,c)=>{ if(!num(mm[c])) return t; const own=ownRate(projCurs(p),num(p.fx),c,pick), rb=own?{r:own,approx:false}:rateBetween(c,pick); if(c!==pick) used.set(fxText(c,pick,rb.r),rb.approx); return t+num(mm[c])*rb.r; },0); };
    const fig=(k,label)=>{ const L=list.filter(p=>homeSees(p,k)); return L.length?[label,rCur(L.reduce((t,p)=>t+toT(p,k),0),CUR_INFO[pick].dec),L.length]:null; };
    const C=fig("contract","Contract value"), Rc=fig("recv","Money received"), Sp=fig("spent","Money spent"), vals=[C,Rc,Sp,Rc&&["Cash balance",Rc[1]+rCur(list.filter(p=>homeSees(p,"recv")).reduce((t,p)=>t+toT(p,"back"),0),CUR_INFO[pick].dec)-Sp[1],Rc[2]]].filter(Boolean); const approx=[...used.values()].some(Boolean);
    line="<div class='co-all'><div class='co-all-h'><span>"+h(T("All projects in one currency"))+"</span><select data-chg='coCur' class='notr' aria-label='"+h(T("Currency"))+"'>"+CUR_ORDER.map(c=>"<option"+(c===pick?" selected":"")+">"+c+"</option>").join("")+"</select><span class='grow'></span><button class='icon-btn' data-act='coAllOff' aria-label='"+h(T("Hide"))+"' title='"+h(T("Hide"))+"'>×</button></div>"+
      "<div class='co-all-k'>"+vals.map(v=>"<div><span>"+h(T(v[0]))+"</span><b class='num'>"+(used.size?"≈ ":"")+h(moneyReal(pick,v[1]))+"</b>"+homePart(v[2],list.length)+"</div>").join("")+"</div>"+
      (used.size?"<p class='hint'>"+h(T("Rates used"))+": <span class='notr'>"+[...used].map(([txt,ap])=>"<bdi dir='ltr' style='white-space:nowrap'>"+h(txt)+"</bdi>"+(ap?" ("+h(T("approximate"))+")":"")).join(" · ")+"</span>"+(approx?" — "+h(T("record today's rates in the Price tracker for exact figures.")):"")+"</p>":"")+"</div>"; }
  const i=s.indexOf("<div class='tbl-wrap'><table class='co-tbl'>"); s=i>0?s.slice(0,i)+line+s.slice(i):s+line; }catch(e){ console.warn(e); } return s; }; }
//@}
//@{full
Object.assign(ACT,{ libFill:()=>libFillModal(null,null), fxUpdate:()=>fxUpdate(), curConvert:()=>curConvert(), convFinish:()=>convFinish(),
//@}
//@{boq
Object.assign(ACT,{ libFill:()=>libFillModal(null,null), fxUpdate:()=>fxUpdate(), curConvert:()=>curConvert(), convFinish:()=>convFinish() });
//@}
//@{full
  coAllOn:()=>{ const p=projects.find(x=>x.sum); lsSet("babyCoCur",p?projCurs(p)[p.currency==="USD"?1:0]:"USD"); render(); }, coAllOff:()=>{ lsSet("babyCoCur",""); render(); } });
Object.assign(CHG,{ coCur:el=>{ lsSet("babyCoCur",el.value); render(); } });
["coAllOn","coAllOff"].forEach(a=>RO_ACTS.add(a)); RO_CHG.add("coCur");
//@}
