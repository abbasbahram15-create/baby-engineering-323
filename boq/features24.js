/* ============================================================
   v30 — material requests: the buyer's To buy list, price checks
   with cost control, purchases with invoice photos made into one PDF
   ============================================================ */
const mrSafeUrl=u=>{ u=String(u||"").trim(); return /^(https?:\/\/|blob:|data:image\/|data:application\/pdf)/i.test(u)?u:""; };
const mrCanCheck=()=>!mrIsSite()&&!sharedMode&&!adminViewing&&baseCanWrite&&hasPerm("priceCheck");
const mrCanAddInv=()=>!mrIsSite()&&!sharedMode&&!adminViewing&&baseCanWrite&&(hasPerm("buy")||hasPerm("cashEdit"));

/* ---------------- what is left to buy ---------------- */
function mrToBuyLines(S){ S=S||mrState();
  return S.lines.filter(l=>num((S.alloc[l.id]||{}).toBuy)>1e-9).sort((a,b)=>String(a.needBy||"9").localeCompare(String(b.needBy||"9"))||((a.createdAt||0)-(b.createdAt||0))); }
// the latest price check for a request line
function mrCheckOf(lineId){ let best=null; (MR.checks||[]).forEach(c=>{ if((c.reqIds||[]).includes(lineId)&&(!best||(c.at||0)>(best.at||0))) best=c; }); return best; }
function mrCheckChip(c){ if(!c) return ""; if(c.status==="waiting") return "<span class='chip warn'>"+h(T("Waiting for cost control"))+"</span>";
  return "<span class='chip "+(c.status==="ok"?"ok":"bad")+"'>"+h(T("Cost control"))+": "+h(T(c.status==="ok"?"OK":"Too high"))+"</span>"+(c.ans?" <span class='small mr-chk-ans'>"+h(c.ans)+"</span>":""); }
function mrToBuyCard(){
  if(!canBuy()||!P||!P.siteKey) return ""; const S=mrState(); const L=mrToBuyLines(S); if(!L.length) return "";
  let s="<div class='card mr-buy'><div class='card-h'><h3>"+h(T("To buy"))+" <span class='num muted'>"+L.length+"</span></h3><button class='btn small ghost' data-act='mrBuyTicked'>"+h(T("Buy ticked together"))+"</button></div>"+
    "<p class='hint'>"+h(T("What the store can't cover, earliest needed first. Tick lines of the same material to buy them together."))+"</p>";
  s+=L.map(l=>{ const a=S.alloc[l.id], late=S.late.has(l.id), c=mrCheckOf(l.id);
    return "<div class='mr-tb"+(late?" late":"")+"' data-id='"+h(l.id)+"'><label class='chk'><input type='checkbox' class='mr-tbon' aria-label='"+h(T("Buy together"))+"'></label>"+
      "<div class='mr-tbm'><b>"+h(T(l.mat))+"</b> <b class='num mr-tbq'>"+qtyOut(a.toBuy,l.unit)+"</b> "+h(T(l.unit))+(a.fromStore>0?" <span class='muted small'>("+h(T("in store"))+" "+qtyOut(a.fromStore,l.unit)+")</span>":"")+
      "<div class='small muted'>"+h(l.locName||"")+" · @"+h(l.by)+" · "+h(T("needed by"))+" <b class='"+(late?"up":"")+"'>"+h(mrDay(l.needBy))+"</b>"+(late?" <span class='chip bad'>"+h(T("Late"))+"</span>":"")+"</div>"+
      (c?"<div class='mr-tbc'>"+mrCheckChip(c)+"</div>":"")+"</div>"+
      "<div class='btn-row'><button class='btn small ghost' data-act='mrAskCheck' data-id='"+h(l.id)+"'>"+h(T("Ask cost control"))+"</button><button class='btn small' data-act='mrBuyLine' data-id='"+h(l.id)+"'>"+h(T("Record purchase"))+"</button></div></div>"; }).join("");
  return s+"</div>"; }
function mrBuyLines(L,S){ const l0=L[0]; const qty=L.reduce((a,l)=>a+num((S.alloc[l.id]||{}).toBuy),0); mrPurchaseForm({k:l0.k,mat:l0.mat,unit:l0.unit,qty:mrQty(qty,l0.unit),reqIds:L.map(l=>l.id)}); }
function mrBuyTicked(){ const ids=[...document.querySelectorAll("#main .mr-tbon:checked")].map(x=>x.closest(".mr-tb").dataset.id);
  if(!ids.length) return toast(T("Tick the lines to buy together"));
  const S=mrState(); const L=ids.map(id=>S.lines.find(l=>l.id===id)).filter(Boolean); if(!L.length) return;
  if(new Set(L.map(l=>l.k)).size>1) return toast(T("Tick lines of the same material")); mrBuyLines(L,S); }

/* ---------------- suppliers typed before (pick one or type a new one) ---------------- */
function mrSuppliers(){ const seen=new Map(); const add=(s,at)=>{ s=String(s||"").trim(); if(!s) return; const k=mrSupKey(s); const e=seen.get(k); if(!e||at>e.at) seen.set(k,{name:s,at}); };
  (purchases||[]).forEach(p=>add(p.supplier,Date.parse(p.date||"")||p.createdAt||0)); (MR.checks||[]).forEach(c=>(c.quotes||[]).forEach(q=>add(q.sup,c.at||0)));
  return [...seen.values()].sort((a,b)=>b.at-a.at).map(x=>x.name); }
const mrSupDatalist=()=>"<datalist id='mrSupList'>"+mrSuppliers().map(s=>"<option value='"+h(s)+"'>").join("")+"</datalist>";
const mrCurSelect=(cls,attr)=>{ const cf=curField(); return "<select class='"+cls+"'"+(attr||"")+">"+cf.options.map(o=>"<option value='"+h(o.value)+"'"+(o.value===cf.value?" selected":"")+">"+h(o.label)+"</option>").join("")+"</select>"; };

/* ---------------- price check: buyer asks, cost control answers (advice only) ---------------- */
function mrPriceCheckForm(L){
  if(!canBuy()||!L.length) return; const S=mrState(); const l0=L[0]; const qty=mrQty(L.reduce((a,l)=>a+num((S.alloc[l.id]||{}).toBuy),0),l0.unit);
  const qRow=()=>"<div class='mr-pq row-fields'><label class='fld'><span>"+h(T("Supplier"))+"</span><input class='mr-pq-sup' list='mrSupList'></label><label class='fld w-sm'><span>"+h(T("Price per unit"))+"</span><input class='mr-pq-price num' type='number' step='any' min='0'></label><label class='fld w-sm'><span>"+h(T("Currency"))+"</span>"+mrCurSelect("mr-pq-cur")+"</label></div>";
  const body="<p class='mr-job'><b>"+h(T(l0.mat))+"</b> · <span class='num'>"+qtyOut(qty,l0.unit)+"</span> "+h(T(l0.unit))+"</p><div id='mrPqRows'>"+qRow()+"</div>"+
    "<div class='btn-row'><button type='button' class='btn ghost small' id='mrPqAdd'>＋ "+h(T("Another supplier"))+"</button><label class='btn ghost small'>📷 "+h(T("Photo of the quote (optional)"))+"<input type='file' id='mrPcPh' accept='image/*' hidden></label><span id='mrPcPhN' class='small muted'></span></div>"+
    "<label class='fld'><span>"+h(T("Note (optional)"))+"</span><input id='mrPcNote'></label>"+mrSupDatalist()+
    "<p class='hint'>"+h(T("Cost control compares these prices with the bill and the last prices paid. Their answer is advice: you can buy either way."))+"</p>";
  const m=modalShell(T("Ask cost control"),body,{ok:T("Send to cost control"),wide:true}); m.box.classList.add("mr-pc"); const $=q=>m.box.querySelector(q);
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  $("#mrPqAdd").onclick=()=>{ $("#mrPqRows").insertAdjacentHTML("beforeend",qRow()); };
  let photo=null; $("#mrPcPh").addEventListener("change",e=>{ photo=e.target.files[0]||null; $("#mrPcPhN").textContent=photo?photo.name:""; });
  $("[data-ok]").onclick=()=>{ const quotes=[...m.box.querySelectorAll(".mr-pq")].map(r=>({sup:r.querySelector(".mr-pq-sup").value.trim(),price:num(r.querySelector(".mr-pq-price").value),cur:normCur(r.querySelector(".mr-pq-cur").value)})).filter(q=>q.sup||q.price>0);
    if(!quotes.length||quotes.some(q=>!(q.price>0))) return toast(T("Enter each supplier's price per unit"));
    const note=$("#mrPcNote").value.trim(); m.close();
    guard(async()=>{ let ph=null; if(photo){ const up=await uploadPhotos([photo]); ph=up[0]||null; }
      const d={k:l0.k,mat:l0.mat,unit:l0.unit,qty,reqIds:L.map(l=>l.id),quotes,photo:ph,note,status:"waiting",by:mrBy(),at:Date.now()};
      const r=await pcol("pchecks").add(d); const ck=Object.assign({id:r.id},d); MR.checks.push(ck);
      logAct("Price check",T(l0.mat)+" · "+quotes.map(q=>q.sup+" "+moneyIn(q.cur,q.price)).join(", ")); render(); toast(T("Sent to cost control")); mrAfter("check",{check:ck}); }); };
}
// the price tracker of the person looking (matched by the material's name)
function mrTrackerPrice(mat){ if(!PH) return null; const n=s=>String(s||"").trim().toLowerCase(); const want=new Set([n(mat),n(T(mat))]);
  const L=PH.filter(x=>!fxPairOf(x.key)&&num(x.price)>0&&(want.has(n(x.name))||want.has(n(phName(x.key))))).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.createdAt||0)-(b.createdAt||0));
  return L[L.length-1]||null; }
function mrLastPaid(k){ return (purchases||[]).filter(p=>p.k===k&&num(p.price)>0).sort((a,b)=>(b.date||"").localeCompare(a.date||"")||((b.createdAt||0)-(a.createdAt||0)))[0]||null; }
function mrCheckBox(c,canAns){
  const bill=(P.matPrices||{})[c.k], billCur=(P.matPricesCur||{})[c.k]||curCode(), lp=mrLastPaid(c.k), tp=mrTrackerPrice(c.mat);
  let s="<div class='mr-chk' data-id='"+h(c.id)+"'><div class='mr-chk-h'><b>"+h(T(c.mat))+"</b> <span class='num'>"+qtyOut(c.qty,c.unit)+"</span> "+h(T(c.unit))+" <span class='muted small'>@"+h(c.by)+" · "+h(mrDay(c.at))+"</span> "+mrCheckChip(c)+"</div>";
  s+="<div class='tbl-wrap'><table class='mr-chk-t'><tbody>"+(c.quotes||[]).map(q=>"<tr><td>"+h(q.sup||"—")+"</td><td class='r num strong'>"+nat(q.price,q.cur)+"</td></tr>").join("")+
    "<tr class='muted'><td>"+h(T("Price in the bill"))+"</td><td class='r num'>"+(bill!=null&&bill!==""?nat(bill,billCur):"—")+"</td></tr>"+
    "<tr class='muted'><td>"+h(T("Last price paid"))+(lp?" <span class='small'>("+h(lp.supplier||"—")+" · "+h(mrDay(lp.date))+")</span>":"")+"</td><td class='r num'>"+(lp?nat(lp.price,lp.cur):"—")+"</td></tr>"+
    "<tr class='muted'><td>"+h(T("Price tracker"))+(tp?" <span class='small'>("+h(mrDay(tp.date))+")</span>":"")+"</td><td class='r num'>"+(tp?h(phMoney(tp)):"—")+"</td></tr></tbody></table></div>";
  if(c.photo&&mrSafeUrl(c.photo.url)) s+="<a class='lnk small' href='"+h(mrSafeUrl(c.photo.url))+"' target='_blank' rel='noopener'>📷 "+h(T("Photo of the quote"))+"</a>";
  if(c.note) s+="<p class='hint'>"+h(c.note)+"</p>";
  if(canAns&&c.status==="waiting") s+="<div class='row-fields mr-ans'><label class='fld'><span>"+h(T("Comment for the buyer (optional)"))+"</span><input class='mr-ans-in'></label><button class='btn small' data-act='mrCheckAns' data-id='"+h(c.id)+"' data-v='ok'>✓ "+h(T("OK"))+"</button><button class='btn small danger-ghost' data-act='mrCheckAns' data-id='"+h(c.id)+"' data-v='high'>"+h(T("Too high"))+"</button></div>";
  return s+"</div>"; }
function mrChecksCard(){
  const cc=mrCanCheck(), buyer=canBuy(); if(!(cc||buyer)||!P||!P.siteKey) return "";
  const all=(MR.checks||[]).slice().sort((a,b)=>(b.at||0)-(a.at||0)); const wait=all.filter(c=>c.status==="waiting"), done=all.filter(c=>c.status!=="waiting").slice(0,10);
  if(!cc&&!all.length) return ""; if(cc&&!PH&&!MR.phAsk){ MR.phAsk=true; loadPH().then(()=>render()); }
  let s="<div class='card mr-checks'><div class='card-h'><h3>"+h(T("Price checks"))+(wait.length?" <span class='num muted'>"+wait.length+"</span>":"")+"</h3></div>";
  s+=wait.length?wait.map(c=>mrCheckBox(c,cc)).join(""):"<p class='hint'>"+h(T("No price checks waiting."))+"</p>";
  if(done.length) s+="<details class='mr-chk-done'><summary>"+h(T("Answered"))+" ("+done.length+")</summary>"+done.map(c=>mrCheckBox(c,false)).join("")+"</details>";
  return s+"</div>"; }
async function mrAnswerCheck(id,status,ans){ if(!mrCanCheck()) return; const c=(MR.checks||[]).find(x=>x.id===id); if(!c) return;
  const upd={status:status==="ok"?"ok":"high",ans:String(ans||"").trim(),ansBy:mrBy(),ansAt:Date.now()}; await pdoc("pchecks",id).update(upd); Object.assign(c,upd);
  logAct("Price check answered",T(c.mat)+" · "+T(upd.status==="ok"?"OK":"Too high")); render(); toast(T("Answer sent to the buyer")); mrAfter("ans",{check:c}); }

/* ---------------- invoice photos → one PDF ---------------- */
const mrPdfName=(s,def)=>{ s=String(s||"").trim().replace(/[\\/:*?"<>|]/g,"-"); if(!s) s=def||"Invoice"; return /\.pdf$/i.test(s)?s:s+".pdf"; };
async function mrMakeInvoice(files,name){
  if(!assetsCap) throw new Error("uploads not available");
  const pages=[]; for(const f of files){ const b=await compressImage(f); pages.push({bytes:new Uint8Array(await b.arrayBuffer())}); }
  const pdf=mrPdfFromJpegs(pages), fn=mrPdfName(name);
  const blob=typeof File==="function"?new File([pdf],fn,{type:"application/pdf"}):new Blob([pdf],{type:"application/pdf"});
  const a=await assetsCap.upload(blob); return {url:a.url,assetId:a.id,pages:pages.length,size:pdf.length,name:fn}; }
async function mrInvoiceSave(inv,o){
  const d={name:inv.name,url:inv.url,assetId:inv.assetId,pages:inv.pages,size:inv.size,from:o.from,by:mrBy(),at:Date.now(),pid:o.pid||null,inId:o.inId||null,sup:o.sup||"",mat:o.mat||"",k:o.k||"",date:o.date||today_(),checked:false};
  const r=await pcol("invoices").add(d); MR.invs.push(Object.assign({id:r.id},d)); return r.id; }
// the photo picker used by every invoice form: thumbnails, an editable name, and what happens without a photo
function mrInvHtml(){ return "<div class='mr-inv'><b>"+h(T("Invoice"))+"</b><label class='btn ghost'>📷 "+h(T("Add invoice photos"))+"<input type='file' id='mrInvPh' accept='image/*' multiple hidden></label>"+
  "<div class='ph-grid' id='mrInvPrev'></div><label class='fld' id='mrInvNameW' hidden><span>"+h(T("Invoice name"))+"</span><input id='mrInvName' dir='auto'></label><p class='hint' id='mrInvSt'></p></div>"; }
function mrInvBind(box,auto){ const $=q=>box.querySelector(q); let files=[], edited=false;
  const paint=()=>{ $("#mrInvPrev").innerHTML=files.map((f,i)=>"<div class='ph'><img src='"+h(f.__u||(f.__u=URL.createObjectURL(f)))+"' alt=''><button type='button' data-rminv='"+i+"' aria-label='"+h(T("Remove"))+"'>×</button></div>").join("");
    $("#mrInvPrev").querySelectorAll("[data-rminv]").forEach(b=>b.onclick=()=>{ files.splice(+b.dataset.rminv,1); paint(); });
    $("#mrInvNameW").hidden=!files.length; if(!edited) $("#mrInvName").value=auto();
    $("#mrInvSt").textContent=files.length?T("Photos: {0} → one PDF file").replace("{0}",files.length):T("Invoice to follow: the purchase shows “Invoice missing” until its photo is added."); };
  $("#mrInvPh").addEventListener("change",e=>{ files=files.concat([...e.target.files]); paint(); });
  $("#mrInvName").addEventListener("input",()=>{ edited=true; });
  paint(); return {files:()=>files.slice(),name:()=>$("#mrInvName").value,refresh:()=>{ if(!edited) $("#mrInvName").value=auto(); }}; }

/* ---------------- recording a purchase (replaces the old form; same fields first, so old habits still work) ---------------- */
function mrPurchaseForm(preset){
  if(!canBuy()) return toast(T("You can't record purchases in this project."));
  const list=()=>{ const opts=purchaseList(items).filter(e=>concOpen(e.mat)==null).map(e=>({value:matKey(e.mat,e.unit),label:T(e.mat)+" ("+T(e.unit)+")"}));
  if(preset&&!opts.some(o=>o.value===preset.k)) opts.unshift({value:preset.k,label:T(preset.mat)+" ("+T(preset.unit)+")"});
  opts.push({value:"_other",label:T("Other material")+"…"}); return opts; }, opts=list();
  const k0=preset?preset.k:opts[0].value, cf=curField(), xf=fxField();
  const fld=(label,inner,cls)=>"<label class='fld"+(cls?" "+cls:"")+"'><span>"+h(T(label))+"</span>"+inner+"</label>";
  const inp=(i,type,val,extra)=>"<input data-f='"+i+"' type='"+type+"'"+(type==="number"?" step='any' min='0'":"")+" value='"+h(val==null?"":val)+"'"+(extra||"")+">";
  const body=(preset&&preset.reqIds&&preset.reqIds.length?"<p class='hint'>"+h(preset.reqIds.length===1?T("For one request line"):T("For {0} request lines").replace("{0}",preset.reqIds.length))+"</p>":"")+
    fld("Material","<select data-f='0'>"+optHtml(opts,k0)+"</select>")+
    "<div class='row-fields' id='mrOther'"+(k0==="_other"?"":" hidden")+">"+fld("Other material name (if not in the list)",inp(1,"text",""))+fld("Unit (other material)",inp(2,"text","pcs"),"w-sm")+"</div>"+
    "<div class='row-fields'>"+fld("Quantity",inp(3,"number",preset?preset.qty:""),"w-sm")+fld("Unit price",inp(4,"number",""),"w-sm")+
      fld("Currency","<select data-f='5'>"+cf.options.map(o=>"<option value='"+h(o.value)+"'"+(o.value===cf.value?" selected":"")+">"+h(o.label)+"</option>").join("")+"</select>","w-sm")+
      "<label class='fld w-sm'><span>"+h(xf.label)+"</span>"+inp(6,"number",xf.value)+"</label></div>"+
    "<div class='row-fields'>"+fld("Supplier",inp(7,"text","", " list='mrSupList' autocomplete='off'"))+fld("Date",inp(8,"date",today_()),"w-sm")+"</div>"+
    fld("Invoice no. / note (optional)",inp(9,"text",""))+mrSupDatalist()+
    "<div class='mr-pay' role='radiogroup' aria-label='"+h(T("Payment"))+"'><label class='chk'><input type='radio' name='mrPay' value='later' checked> "+h(T("Pay later (the accountant pays the supplier)"))+"</label><label class='chk'><input type='radio' name='mrPay' value='now'> "+h(T("Paid on the spot"))+"</label>"+
      "<label class='fld w-sm' id='mrDueW'><span>"+h(T("Pay by (optional)"))+"</span><input type='date' id='mrDue'></label></div>"+mrInvHtml();
  const m=modalShell(T("Record a purchase"),body,{ok:T("Save"),wide:true}); m.box.classList.add("mr-buy-form"); const $=q=>m.box.querySelector(q); const v=i=>{ const e=$("[data-f='"+i+"']"); return e?e.value:""; };
  const matOf=()=>{ const k=v(0); if(k==="_other") return {mat:v(1).trim()||"Other",unit:v(2).trim()||"-"}; if(preset&&k===preset.k) return {mat:preset.mat,unit:preset.unit}; const i=k.lastIndexOf("|"); return {mat:k.slice(0,i),unit:k.slice(i+1)}; };
  const inv=mrInvBind(m.box,()=>mrInvoiceName(v(8)||today_(),v(7).trim(),T(matOf().mat)));
  [0,1,7,8].forEach(i=>$("[data-f='"+i+"']").addEventListener("input",inv.refresh)); $("[data-f='0']").addEventListener("change",()=>{ $("#mrOther").hidden=v(0)!=="_other"; inv.refresh(); });
  m.box.querySelectorAll("input[name=mrPay]").forEach(r=>r.addEventListener("change",()=>{ $("#mrDueW").hidden=$("input[name=mrPay]:checked").value!=="later"; }));
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  if(!(preset&&preset.reqIds&&preset.reqIds.length)) concInForm(m.box,$("[data-f='0']"),()=>optHtml(list(),v(0)));   // buying for a request: its line already says which way
  const first=$("[data-f='3']"); if(first) first.focus();
  $("[data-ok]").onclick=()=>{ const qty=num(v(3)); if(!(qty>0)) return toast(T("Enter a quantity"));
    const mu=matOf(), pay=$("input[name=mrPay]:checked").value==="now"?"now":"later";
    const x={mat:mu.mat,unit:mu.unit,qty,price:num(v(4)),cur:normCur(v(5)),fx:num(v(6),fxRate())||fxRate(),sup:v(7).trim(),date:v(8)||today_(),note:v(9).trim(),pay,due:pay==="later"?$("#mrDue").value||"":"",reqIds:preset&&preset.reqIds||[]};
    const files=inv.files(), name=inv.name(); m.close(); guard(()=>mrSavePurchase(x,files,name)); };
}
async function mrSavePurchase(x,files,invName){
  const d={k:matKey(x.mat,x.unit),mat:x.mat,unit:x.unit,qty:x.qty,price:x.price,cur:x.cur,fx:x.fx,total:r2(x.qty*x.price),supplier:x.sup,date:x.date,note:x.note,by:profile?profile.username:"",createdAt:Date.now(),
    v:30,pay:x.pay,due:x.due,reqIds:x.reqIds,inv:null,invTodo:true};
  let inv=null; if(files.length){ try{ inv=await mrMakeInvoice(files,invName); }catch(e){ console.warn("invoice",e); toast(T("The invoice couldn't be uploaded. Add it later from Purchases.")); } }
  const r=await pcol("purchases").add(d); const pid=r.id, rec=Object.assign({id:pid},d); purchases.unshift(rec);
  if(inv){ const iid=await mrInvoiceSave(inv,{pid,from:"buyer",sup:d.supplier,mat:d.mat,k:d.k,date:d.date}); await pdoc("purchases",pid).update({inv:iid,invTodo:false}); rec.inv=iid; rec.invTodo=false; }
  // the storekeeper sees it as arriving (never its price); stock goes up when he receives it
  if(P.siteKey){ const incD={pid,k:d.k,mat:d.mat,unit:d.unit,qty:d.qty,sup:d.supplier,date:d.date,by:d.by,reqIds:d.reqIds,recvQty:0,createdAt:d.createdAt};
    await db.doc(mrSiteCol("in")+"/"+pid).set(incD); MR.inc.push(Object.assign({id:pid},incD)); }
  if(d.price>0){ P.matPrices=Object.assign({},P.matPrices||{},{[d.k]:d.price}); P.matPricesCur=Object.assign({},P.matPricesCur||{},{[d.k]:d.cur}); await projDoc().update({matPrices:P.matPrices,matPricesCur:P.matPricesCur}); }
  aggCache=null; logAct("Purchase",fmt(d.qty,2)+" "+d.unit+" "+trTo(d.mat,"en")+" · "+moneyIn(d.cur,d.total)); render(); toast(T(rec.invTodo?"Saved — invoice missing":"Saved")); mrAfter("buy",{p:rec,inv:inv?inv.name:""}); return rec; }
// "Invoice to follow": add the photo later
function mrAddInvoiceTo(pid){ const p=(purchases||[]).find(x=>x.id===pid); if(!p||!mrCanAddInv()) return;
  const m=modalShell(T("Add the invoice"),"<p class='mr-job'><b>"+h(T(p.mat))+"</b> · <span class='num'>"+qtyOut(p.qty,p.unit)+"</span> "+h(T(p.unit))+" · "+h(p.supplier||"—")+" · "+h(mrDay(p.date))+"</p>"+mrInvHtml(),{ok:T("Save"),wide:true});
  m.box.classList.add("mr-inv-form"); const ctl=mrInvBind(m.box,()=>mrInvoiceName(p.date,p.supplier,T(p.mat)));
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  m.box.querySelector("[data-ok]").onclick=()=>{ const files=ctl.files(); if(!files.length) return toast(T("Add the invoice photos")); const name=ctl.name(); m.close();
    guard(async()=>{ let inv; try{ inv=await mrMakeInvoice(files,name); }catch(e){ console.warn("invoice",e); return toast(T("The invoice couldn't be uploaded. Check the internet and try again.")); }
      const iid=await mrInvoiceSave(inv,{pid,from:"buyer",sup:p.supplier,mat:p.mat,k:p.k,date:p.date}); await pdoc("purchases",pid).update({inv:iid,invTodo:false}); p.inv=iid; p.invTodo=false;
      logAct("Invoice added",T(p.mat)+" · "+(p.supplier||"")); render(); toast(T("Invoice saved")); mrAfter("inv",{name:inv.name}); }); }; }
// the invoice column of the daily purchase report
function mrPurInvCell(p){ if(!p||!p.v) return ""; if(p.inv){ const i=(MR.invs||[]).find(x=>x.id===p.inv); return " <a class='lnk small mr-pdf' href='"+h(mrSafeUrl(i&&i.url)||"#")+"' target='_blank' rel='noopener'>📄 "+h(T("Invoice"))+"</a>"; }
  if(p.invTodo) return " <span class='chip warn'>"+h(T("Invoice missing"))+"</span>"+(mrCanAddInv()?" <button class='btn small ghost' data-act='mrAddInv' data-id='"+h(p.id)+"'>"+h(T("Add invoice"))+"</button>":""); return ""; }

/* ---------------- where they show ---------------- */
// way 1: inside Site control → Purchases
{ const _sp=scPurchases; scPurchases=function(){ return (mrStepsOn()?mrToBuyCard()+mrChecksCard():"")+_sp(); }; }
// way 2: on top of "Needs me" in the Material requests tab
MR_TOP.push(()=>mrToBuyCard(), ()=>mrCanCheck()?mrChecksCard():"");
MR_NEEDS.push((g,S)=>canBuy()&&g.lines.some(l=>num((S.alloc[l.id]||{}).toBuy)>1e-9), (g,S)=>mrCanCheck()&&g.lines.some(l=>{ const c=mrCheckOf(l.id); return !!c&&c.status==="waiting"; }));
// a deleted purchase that never arrived is no longer on its way
{ const _dp=ACT.delPurchase; ACT.delPurchase=async d=>{ const p=(purchases||[]).find(x=>x.id===d.id);
    if(p&&p.v){ const inc=(MR.inc||[]).find(x=>x.id===p.id); if(inc&&num(inc.recvQty)>0) return toast(T("Already received in the store, so it can't be deleted. Correct the store instead.")); }
    await _dp(d); if(p&&p.v&&!purchases.some(x=>x.id===p.id)&&P.siteKey){ try{ await db.doc(mrSiteCol("in")+"/"+p.id).delete(); }catch(e){} MR.inc=MR.inc.filter(x=>x.id!==p.id); render(); } }; }
{ const _r=ACT.scRefresh; ACT.scRefresh=async(...a)=>{ await loadMR(); return _r(...a); }; }
Object.assign(ACT,{ addPurchase:()=>mrPurchaseForm(null),
  mrAskCheck:d=>{ const l=mrState().lines.find(x=>x.id===d.id); if(l) mrPriceCheckForm([l]); },
  mrBuyLine:d=>{ const S=mrState(); const l=S.lines.find(x=>x.id===d.id); if(l&&canBuy()) mrBuyLines([l],S); },
  mrBuyTicked:()=>{ if(canBuy()) mrBuyTicked(); },
  mrCheckAns:d=>{ const box=[...document.querySelectorAll("#main .mr-chk")].find(x=>x.dataset.id===d.id); const inp=box&&box.querySelector(".mr-ans-in"); return mrAnswerCheck(d.id,d.v,inp?inp.value:""); },
  mrAddInv:d=>mrAddInvoiceTo(d.id) });
["mrAskCheck","mrBuyLine","mrBuyTicked","mrCheckAns","mrAddInv"].forEach(a=>RO_ACTS.add(a));

/* ============================================================
   the storekeeper: arriving, receiving (stock goes up now), invoice photos,
   telling the engineer, ready to collect → hand out
   ============================================================ */
const mrOnWay=x=>r2(num(x.qty)-num(x.recvQty));
function mrArrivingList(){ const inc=mrIsSite()?(wk.inc||[]):(MR.inc||[]); return inc.filter(x=>mrOnWay(x)>1e-9).sort((a,b)=>String(a.date||"").localeCompare(String(b.date||""))||((a.createdAt||0)-(b.createdAt||0))); }
// office people do the storekeeper's steps when they hold the store permission or the team has no storekeeper on site
const mrNoSiteKeeper=()=>!allPeople().some(m=>memberIsSite(m)&&permsOf(m).includes("store"));
const mrOfficeKeeper=()=>!mrIsSite()&&canStore()&&(hasPerm("store")||mrNoSiteKeeper());
function mrArrivingCard(){ if(!canStore()) return ""; const L=mrArrivingList(); if(!L.length) return "";
  return "<div class='card mr-arr-card'><div class='card-h'><h3>"+h(T("Arriving"))+" <span class='num muted'>"+L.length+"</span></h3></div>"+
    "<p class='hint'>"+h(T("Bought by the buyer and on its way. Receive what arrives: the store goes up only then."))+"</p>"+L.map(x=>{ const rem=mrOnWay(x);
    return "<div class='mr-arr' data-id='"+h(x.id)+"'><div class='mr-tbm'><b>"+h(T(x.mat))+"</b> <b class='num mr-arq'>"+qtyOut(rem,x.unit)+"</b> "+h(T(x.unit))+
      (num(x.recvQty)>0?" <span class='muted small'>("+h(T("received"))+" "+qtyOut(x.recvQty,x.unit)+" / "+qtyOut(x.qty,x.unit)+")</span>":"")+
      "<div class='small muted'>"+[x.sup,T("bought")+" "+mrDay(x.date),"@"+(x.by||"")].filter(Boolean).map(h).join(" · ")+"</div></div><button class='btn small' data-act='mrReceive' data-id='"+h(x.id)+"'>"+h(T("Receive"))+"</button></div>"; }).join("")+"</div>"; }
function mrReceive(inId){ if(!canStore()) return; const x=mrArrivingList().find(i=>i.id===inId); if(!x) return; const rem=mrOnWay(x);
  const body="<p class='mr-job'><b>"+h(T(x.mat))+"</b> · "+h(x.sup||"—")+" · "+h(T("bought"))+" "+h(mrDay(x.date))+" · @"+h(x.by||"")+"</p>"+
    "<p class='hint'>"+h(T("Bought"))+" <b class='num'>"+qtyOut(x.qty,x.unit)+"</b> "+h(T(x.unit))+(num(x.recvQty)>0?" · "+h(T("already received"))+" <b class='num'>"+qtyOut(x.recvQty,x.unit)+"</b>":"")+"</p>"+
    "<div class='row-fields'><label class='fld w-sm'><span>"+h(T("Quantity that arrived"))+"</span><input id='mrRq' type='number' step='any' min='0' value='"+h(rem)+"'></label><label class='fld'><span>"+h(T("Note (optional)"))+"</span><input id='mrRn'></label></div>"+
    "<p class='hint'>"+h(T("If less arrived, the rest stays on its way."))+"</p>"+mrInvHtml();
  const m=modalShell(T("Receive")+" — "+T(x.mat),body,{ok:T("Receive"),wide:true}); m.box.classList.add("mr-rcv"); const $=q=>m.box.querySelector(q);
  const ctl=mrInvBind(m.box,()=>mrInvoiceName(today_(),x.sup,T(x.mat)));
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); }); $("#mrRq").focus();
  $("[data-ok]").onclick=()=>{ const q=num($("#mrRq").value); if(!(q>0)) return toast(T("Enter a quantity")); const files=ctl.files(), name=ctl.name(), note=$("#mrRn").value.trim(); m.close();
    guard(async()=>{ await addMove({type:"in",src:"receipt",inId:x.id,pid:x.pid||null,k:x.k,mat:x.mat,unit:x.unit,qty:q,supplier:x.sup||"",note});
      const now=Date.now(), upd={recvQty:r2(num(x.recvQty)+q),recvAt:x.recvAt||now,recvBy:x.recvBy||mrBy(),lastRecvAt:now};
      await db.doc(mrSiteCol("in")+"/"+x.id).update(upd); Object.assign(x,upd);
      const iid=files.length?await mrStoreInvoice(files,name,{inId:x.id,pid:x.pid,sup:x.sup,mat:x.mat,k:x.k}):null;
      if(!mrIsSite()) logAct("Received into store",fmt(q,2)+" "+x.unit+" "+trTo(x.mat,"en")+(x.sup?" · "+x.sup:"")); render(); toast(T("Received")); if(iid) mrAfter("inv",{name:mrPdfName(name)}); }); }; }
// an invoice photographed at the store: from the site app it waits in a drop-box (no prices on site); from the office it goes straight in
async function mrStoreInvoice(files,name,o){ let inv; try{ inv=await mrMakeInvoice(files,name); }catch(e){ console.warn("invoice",e); toast(T("The invoice couldn't be uploaded. Check the internet and try again.")); return null; }
  if(mrIsSite()){ const d={name:inv.name,url:inv.url,assetId:inv.assetId,pages:inv.pages,size:inv.size,by:mrBy(),at:Date.now(),inId:o.inId||null,pid:o.pid||null,sup:o.sup||"",mat:o.mat||"",k:o.k||"",date:today_()};
    const r=await db.collection(mrSiteCol("iv")).add(d); wk.drops=(wk.drops||[]).concat([Object.assign({id:r.id},d)]); return r.id; }
  const iid=await mrInvoiceSave(inv,{pid:o.pid||null,inId:o.inId||null,from:"store",sup:o.sup,mat:o.mat,k:o.k,date:today_()}); await mrLinkInv(o.pid,iid); return iid; }
// a purchase still waiting for its invoice gets this one
async function mrLinkInv(pid,iid){ if(!pid||!iid) return; let p=(purchases||[]).find(x=>x.id===pid);
  if(!p){ try{ const s=await pdoc("purchases",pid).get(); if(s.exists) p=Object.assign({id:pid},s.data()); }catch(e){} }
  if(!p||!p.v||p.inv) return; await pdoc("purchases",pid).update({inv:iid,invTodo:false}); p.inv=iid; p.invTodo=false; }
// office side: move the drop-box into the invoices (same id, so two people collecting at once make one invoice)
async function mrCollectDrops(){
  if(mrIsSite()||!P||!P.siteKey||sharedMode||adminViewing||!baseCanWrite||!(hasPerm("cash")||hasPerm("buy"))) return 0; const drops=(MR.drops||[]).slice(); if(!drops.length) return 0; let n=0;
  for(const dr of drops){ try{ const inc=dr.inId?(MR.inc||[]).find(x=>x.id===dr.inId):null; const pid=dr.pid||(inc&&inc.pid)||null;
      const d={name:dr.name||"Invoice.pdf",url:mrSafeUrl(dr.url),assetId:dr.assetId||null,pages:dr.pages||1,size:dr.size||0,from:"store",by:dr.by||"",at:dr.at||Date.now(),pid,inId:dr.inId||null,sup:dr.sup||"",mat:dr.mat||"",k:dr.k||"",date:dr.date||mrIso(dr.at),checked:false,collectedBy:mrBy(),collectedAt:Date.now()};
      await pdoc("invoices",dr.id).set(d); if(!MR.invs.some(x=>x.id===dr.id)) MR.invs.push(Object.assign({id:dr.id},d)); await mrLinkInv(pid,dr.id);
      await db.doc(mrSiteCol("iv")+"/"+dr.id).delete(); MR.drops=MR.drops.filter(x=>x.id!==dr.id); n++; }catch(e){ console.warn("collect invoice",e); } }
  if(n) logAct("Invoices received from the store",String(n)); return n; }
// site app: the storekeeper sees the names of the invoices he sent, never their contents
function mrSentCard(){ if(!mrIsSite()) return ""; const me=mrBy(); const L=(wk.drops||[]).filter(d=>d.by===me); if(!L.length) return "";
  return "<div class='card mr-sent'><div class='card-h'><h3>"+h(T("Invoices sent to the office"))+"</h3></div><ul class='mr-sent-l'>"+L.map(d=>"<li><span class='notr' dir='auto'>"+h(d.name)+"</span> <span class='muted small'>"+h(mrDay(d.at))+"</span></li>").join("")+"</ul><p class='hint'>"+h(T("The office takes them in when the accountant or buyer next opens the project."))+"</p></div>"; }
// in store for a request → tell the engineer; ready to collect → hand out
function mrReadyCards(){ if(!canStore()) return ""; const S=mrState(); let s="";
  const toTell=S.lines.filter(l=>S.status[l.id]==="instore"&&!l.readyAt), ready=S.lines.filter(l=>S.status[l.id]==="ready");
  if(toTell.length){ const G=new Map(); toTell.forEach(l=>{ const g=G.get(l.grp)||[]; g.push(l); G.set(l.grp,g); });
    s+="<div class='card mr-tell'><div class='card-h'><h3>"+h(T("In store — tell the engineer"))+" <span class='num muted'>"+G.size+"</span></h3></div>"+[...G.values()].map(L=>{ const l0=L[0], late=L.some(l=>S.late.has(l.id));
      return "<div class='mr-tg"+(late?" late":"")+"'><div class='mr-tbm'>"+L.map(l=>"<div><b>"+h(T(l.mat))+"</b> <span class='num'>"+qtyOut(S.alloc[l.id].rem,l.unit)+"</span> "+h(T(l.unit))+"</div>").join("")+
        "<div class='small muted'>@"+h(l0.by)+(l0.locName?" · "+h(l0.locName):"")+" · "+h(T("needed by"))+" <b class='"+(late?"up":"")+"'>"+h(mrDay(l0.needBy))+"</b></div></div><button class='btn small' data-act='mrTell' data-ids='"+h(L.map(l=>l.id).join(","))+"'>"+h(T("Tell the engineer"))+"</button></div>"; }).join("")+"</div>"; }
  if(ready.length) s+="<div class='card mr-ready'><div class='card-h'><h3>"+h(T("Ready to collect"))+" <span class='num muted'>"+ready.length+"</span></h3></div>"+ready.map(l=>"<div class='mr-tg'><div class='mr-tbm'><b>"+h(T(l.mat))+"</b> <span class='num'>"+qtyOut(S.alloc[l.id].rem,l.unit)+"</span> "+h(T(l.unit))+
    "<div class='small muted'>@"+h(l.by)+(l.locName?" · "+h(l.locName):"")+" · "+h(T("told"))+" "+h(mrDay(l.readyAt))+"</div></div><button class='btn small' data-act='stOut' data-req='"+h(l.id)+"'>"+h(T("Hand out"))+"</button></div>").join("")+"</div>";
  return s; }
function mrPhoneOfUser(u){ if(!u) return ""; if(mrIsSite()){ const d=wk.data||{}; const m=(d.members||[]).find(x=>x.username===u); return m&&m.phone||""; } const m=allPeople().find(x=>x.username===u); return m&&m.phone||""; }
// WhatsApp cannot be sent by the app: it opens with the message written and the number filled in; the person presses Send
function mrWaPrompt(title,toName,phone,text){ text=latinDigits(text);
  const body="<p class='hint'>"+h(T("Message to"))+" <b>"+h(toName||"")+"</b>"+(phone?" · <bdi class='notr' dir='ltr'>"+h(phone)+"</bdi>":"")+"</p><div class='mr-wa-msg notr' dir='auto'>"+h(text).replace(/\n/g,"<br>")+"</div>"+
    (phone?"":"<p class='hint'>"+h(T("No phone number saved for this person: WhatsApp opens and you pick the contact."))+"</p>")+
    "<a class='btn mr-wa' data-wa href='"+h(mrWaUrl(phone,text))+"' target='_blank' rel='noopener'>"+h(T("Open WhatsApp"))+"</a>";
  const m=modalShell(title,body,{ok:T("Done"),cancel:false}); m.box.classList.add("mr-wa-box"); m.box.querySelectorAll("[data-x],[data-ok]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); }); }
async function mrTellEngineer(ids){ if(!canStore()) return; const S=mrState(); const L=ids.map(id=>S.lines.find(l=>l.id===id)).filter(l=>l&&!l.readyAt&&S.status[l.id]==="instore"); if(!L.length) return;
  const by=mrBy(), at=Date.now(); for(const l of L) await mrLineUpdate(l.id,{readyAt:at,readyBy:by}); render();
  const l0=L[0]; const text=T("Your materials are in the store, ready to collect:")+"\n"+L.map(l=>"• "+T(l.mat)+" "+qtyOut((S.alloc[l.id]||{}).rem||l.qty,l.unit)+" "+T(l.unit)).join("\n")+(l0.locName?"\n"+T("For")+": "+l0.locName:"");
  if(!mrIsSite()) logAct("Ready to collect","@"+l0.by+" · "+L.length);
  mrWaPrompt(T("Tell the engineer"),"@"+l0.by,mrPhoneOfUser(l0.by),text); }
// way 1: on top of the Store screen (site app and office)
{ const _sb=storeBody; storeBody=function(){ const base=_sb(); return (mrStepsOn()?mrArrivingCard()+mrReadyCards():"")+mrSentCard()+base; }; }
// way 2: the Requests tab (site app) and "Needs me" (office people who keep the store)
MR_WK_TOP.push(()=>wkCan("store")?mrArrivingCard()+mrReadyCards()+mrSentCard():"");
MR_TOP.push(()=>mrOfficeKeeper()?mrArrivingCard()+mrReadyCards():"");
MR_NEEDS.push((g,S)=>mrOfficeKeeper()&&g.lines.some(l=>S.status[l.id]==="instore"&&!l.readyAt));
{ const _sr=ACT.stRefresh; ACT.stRefresh=async(...a)=>{ try{ if(mrIsSite()) await wkLoadMR(); else await loadMR(); }catch(e){} return _sr(...a); }; }
Object.assign(ACT,{ mrReceive:d=>mrReceive(d.id), mrTell:d=>mrTellEngineer(String(d.ids||"").split(",").filter(Boolean)) });
["mrReceive","mrTell"].forEach(a=>RO_ACTS.add(a));
