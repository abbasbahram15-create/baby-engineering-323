/* ============================================================
   v30 — material requests: the accountant. Invoices (check, enter
   amounts), unpaid invoices per supplier and currency, paying
   suppliers (oldest first), Excel, Documents → Invoices
   The cash book counts a purchase when it is paid (features9).
   ============================================================ */
const MR_METHODS={cash:"Cash",bank:"Bank transfer",cheque:"Cheque"};
const mrCanPay=()=>!mrIsSite()&&!sharedMode&&!adminViewing&&baseCanWrite&&hasPerm("supPay");
const mrCanInvEdit=()=>!mrIsSite()&&!sharedMode&&!adminViewing&&baseCanWrite&&(hasPerm("cashEdit")||hasPerm("supPay"));
// who is owed what: every "pay later" purchase and every invoice with an amount, less the payments (oldest first)
function mrMoney(pu=purchases||[],iv=MR.invs||[],pa=MR.pays||[]){ const pay=mrPayables(pu,iv); const S=mrSettleAll(pay,pa,cursNow()); return {pay,paid:S.paid,open:S.open,bal:mrSupplierBalances(pay,S.paid,today_(),pa,S.open,cursNow())}; }
const mrPurOf=id=>id?(purchases||[]).find(x=>x.id===id)||null:null;
const mrInvEnter=i=>!i.pid&&!(num(i.amount)>0);
function mrInvDiffers(i){ const p=mrPurOf(i.pid); return !!p&&i.amount!=null&&i.amount!==""&&Math.abs(num(i.amount)-num(p.total))>0.004; }
const mrCurOpts=sel=>{ const cf=curField(sel); return cf.options.map(o=>"<option value='"+h(o.value)+"'"+(o.value===cf.value?" selected":"")+">"+h(o.label)+"</option>").join(""); };

/* ---------------- Invoices ---------------- */
let mrInvFilter="";
function renderInvoices(){
  const I=(MR.invs||[]).slice().sort((a,b)=>(b.at||0)-(a.at||0)); const F={check:I.filter(i=>!i.checked),enter:I.filter(mrInvEnter),differs:I.filter(mrInvDiffers),all:I};
  const f=mrInvFilter&&F[mrInvFilter]?mrInvFilter:(F.check.length?"check":"all"); const ed=mrCanInvEdit();
  let s="<div class='toolbar'><div class='seg' role='tablist'>"+[["check","To check"],["enter","Amount to enter"],["differs","Amount differs"],["all","All"]].map(([k,l])=>"<button class='"+(f===k?"on":"")+"' data-act='mrInvF' data-v='"+k+"'>"+h(T(l))+" <span class='num'>"+F[k].length+"</span></button>").join("")+"</div></div>";
  if(!F[f].length) return s+"<div class='empty-card'><h3>"+h(T("No invoices here"))+"</h3><p>"+h(T("Invoice photos from the buyer and the storekeeper arrive here as PDFs, each with its purchase."))+"</p></div>";
  s+="<div class='card'><div class='tbl-wrap'><table class='mr-iv-t'><thead><tr><th>"+h(T("Invoice"))+"</th><th>"+h(T("Sent by"))+"</th><th>"+h(T("Purchase"))+"</th><th>"+h(T("Supplier"))+"</th><th class='r'>"+h(T("Amount"))+"</th><th></th></tr></thead><tbody>"+
    F[f].map(i=>{ const p=mrPurOf(i.pid), dif=mrInvDiffers(i), ent=mrInvEnter(i);
      const amt=num(i.amount)>0?nat(i.amount,i.cur||(p&&p.cur)):p?nat(p.total,p.cur):"—";
      return "<tr class='mr-iv' data-id='"+h(i.id)+"'><td><a class='lnk' href='"+h(mrSafeUrl(i.url)||"#")+"' target='_blank' rel='noopener'>📄 <span class='notr' dir='auto'>"+h(i.name||"")+"</span></a><div class='small muted'>"+h(mrDay(i.at))+(i.pages?" · "+i.pages+" "+h(T(i.pages===1?"page":"pages")):"")+"</div></td>"+
        "<td><span class='chip "+(i.from==="store"?"":"muted")+"'>"+h(T(i.from==="store"?"Storekeeper":"Buyer"))+"</span><div class='small muted'>@"+h(i.by||"")+"</div></td>"+
        "<td class='small'>"+(p?h(fmt(p.qty,2)+" "+T(p.unit)+" "+T(p.mat))+"<div class='muted'>"+h(mrDay(p.date))+" · "+h(T(p.pay==="later"?"Pay later":"Paid on the spot"))+"</div>":i.pid?"<span class='muted'>"+h(T("Purchase deleted"))+"</span>":"<span class='chip muted'>"+h(T("No purchase"))+"</span>")+"</td>"+
        "<td>"+h(i.sup||(p&&p.supplier)||"—")+"</td>"+
        "<td class='r num'>"+amt+(dif?"<div><span class='chip warn'>"+h(T("Amount differs"))+"</span> <span class='small muted'>"+h(T("purchase"))+" "+nat(p.total,p.cur)+"</span></div>":"")+(ent?"<div><span class='chip warn'>"+h(T("Amount to enter"))+"</span></div>":"")+"</td>"+
        "<td class='acts'>"+(i.checked?"<span class='chip ok' title='@"+h(i.checkedBy||"")+"'>✓ "+h(T("Checked"))+"</span>":ed?"<button class='btn small ghost' data-act='mrInvCheck' data-id='"+h(i.id)+"'>"+h(T("Mark checked"))+"</button>":"")+
          (ed?"<button class='icon-btn' data-act='mrInvEdit' data-id='"+h(i.id)+"' title='"+h(T("Edit"))+"' aria-label='"+h(T("Edit"))+"'>✎</button>":"")+"</td></tr>"; }).join("")+"</tbody></table></div></div>";
  return s; }
async function mrInvCheck(id){ if(!mrCanInvEdit()) return; const i=(MR.invs||[]).find(x=>x.id===id); if(!i) return; const upd={checked:true,checkedBy:mrBy(),checkedAt:Date.now()};
  await pdoc("invoices",id).update(upd); Object.assign(i,upd); logAct("Invoice checked",i.name||"","cash"); render(); }
function mrInvEdit(id){ if(!mrCanInvEdit()) return; const i=(MR.invs||[]).find(x=>x.id===id); if(!i) return; const p=mrPurOf(i.pid); const xf=fxField(i.fx||(p&&p.fx));
  const body="<label class='fld'><span>"+h(T("Invoice name"))+"</span><input id='ivName' dir='auto' value='"+h(i.name||"")+"'></label>"+
    "<div class='row-fields'><label class='fld'><span>"+h(T("Supplier"))+"</span><input id='ivSup' list='mrSupList' autocomplete='off' value='"+h(i.sup||(p&&p.supplier)||"")+"'></label><label class='fld w-sm'><span>"+h(T("Invoice date"))+"</span><input id='ivDate' type='date' value='"+h(i.date||"")+"'></label></div>"+
    "<div class='row-fields'><label class='fld w-sm'><span>"+h(T("Amount on the invoice"))+"</span><input id='ivAmt' type='number' step='any' min='0' value='"+h(i.amount!=null?i.amount:"")+"'></label><label class='fld w-sm'><span>"+h(T("Currency"))+"</span><select id='ivCur'>"+mrCurOpts(i.cur||(p&&p.cur))+"</select></label>"+
      "<label class='fld w-sm'><span>"+h(xf.label)+"</span><input id='ivFx' type='number' step='any' value='"+h(xf.value)+"'></label><label class='fld w-sm'><span>"+h(T("Pay by (optional)"))+"</span><input id='ivDue' type='date' value='"+h(i.due||(p&&p.due)||"")+"'></label></div>"+
    (p?"<p class='hint'>"+h(T("The purchase says"))+" <b class='num'>"+nat(p.total,p.cur)+"</b>. "+h(T("Enter the invoice amount only if it is different."))+"</p>":"<p class='hint'>"+h(T("This invoice has no purchase. Once its amount is entered it is owed to the supplier."))+"</p>")+mrSupDatalist();
  const m=modalShell(T("Invoice"),body,{ok:T("Save"),wide:true}); m.box.classList.add("mr-iv-form"); const $=q=>m.box.querySelector(q);
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  $("[data-ok]").onclick=()=>{ const av=$("#ivAmt").value.trim(); if(av!==""&&!(num(av)>=0)) return toast(T("Enter the amount"));
    const upd={name:mrPdfName($("#ivName").value,i.name),sup:$("#ivSup").value.trim(),date:$("#ivDate").value||i.date||"",amount:av===""?null:num(av),cur:normCur($("#ivCur").value),fx:num($("#ivFx").value,fxRate())||fxRate(),due:$("#ivDue").value||"",editedBy:mrBy(),editedAt:Date.now()};
    m.close(); guard(async()=>{ await pdoc("invoices",id).update(upd); Object.assign(i,upd); logAct("Invoice edited",(upd.name||"")+(upd.amount!=null?" · "+moneyIn(upd.cur,upd.amount):""),"cash"); render(); toast(T("Saved")); }); }; }

/* ---------------- money paid in the other currency ---------------- */
// used for supplier payments (supPays) and subcontractor payments (subPays). st = what the payment settles: {cur,amount,to,conv,ok}
const ltr=s=>isRTL()?"\u2066"+s+"\u2069":s; // "$ 2,000.00 = IQD 2,630,000" is read from left to right in every language
const settleEq=(x,st)=>ltr(moneyIn(normCur(x.cur),x.amount)+" = "+moneyIn(st.cur,st.amount));
const noRateTxt=x=>T("{0} is not taken off the balance: no exchange rate is stored with this payment.").replace("{0}",ltr(moneyIn(normCur(x.cur),x.amount)));
// the small second line under a payment
function settleNote(x,st){ return !st.conv?"":st.ok?"<div class='muted small'>"+h(ltr("= "+moneyIn(st.cur,st.amount)+(normCur(x.cur)==="USD"?"":" @ "+fxFmt(x.fx))))+"</div>":"<div class='small settle-t settle-no'>"+h(noRateTxt(x))+"</div>"; }
const rateBtn=(col,x,st)=>st.conv?"<button class='btn small ghost' data-act='mrRate' data-col='"+col+"' data-id='"+h(x.id)+"'>"+h(T("Change rate"))+"</button>":"";
// the live line of a pay window: what the payment takes off, once its currency differs from the debt's (to); without a rate the window does not save
function settleLive(box,o){ const line=document.createElement("p"); line.className="mr-settle"; line.setAttribute("role","status"); line.hidden=true; o.after.after(line);
  const now=()=>{ const amt=num(o.amt()), c=normCur(o.cur()); return {conv:amt>0&&c!==o.to,s:mrSettle(amt,c,o.to,num(o.fx.value))}; };
  const up=()=>{ const n=now(); line.hidden=!n.conv; line.textContent=n.s.ok?T(o.text).replace("{0}",ltr(moneyIn(o.to,n.s.amount))):T("Enter the exchange rate"); };
  box.addEventListener("input",up); box.addEventListener("change",up); up();
  const ok=box.querySelector("[data-ok]"), go=ok.onclick; ok.onclick=()=>{ const n=now(); if(n.conv&&!n.s.ok){ o.fx.focus(); return toast(T("Enter the exchange rate")); } go(); }; }
const SETTLE_SUP="Settles {0} of this supplier's invoices at this rate", SETTLE_SUB="Takes {0} off the balance at this rate", SETTLE_ADV="Counts as {0} of his advance at this rate";
// "Change rate": corrects the rate stored with a payment. Only fx is written; the money paid, its date and its cash-book row stay
function mrRate(col,id){ const sub=col==="subPays", adv=col==="advances"; if(!(adv?payEd():sub?canMoneyEdit():mrCanPay())) return; const x=(adv?advances:sub?subPays:MR.pays||[]).find(y=>y.id===id); if(!x) return;
  const sb=adv?workers.find(s=>s.id===x.workerId):sub?subs.find(s=>s.id===x.subId):null, st=adv?{to:normCur(sb&&sb.cur)}:sub?subSettle(x,normCur(sb&&sb.cur)):mrPaySettle(x,mrMoney().pay), who=adv||sub?(sb?sb.name:""):x.sup||"", paid=moneyIn(normCur(x.cur),x.amount), old=num(x.fx);
  const m=modalShell(T("Change rate"),"<p class='mr-job'><b>"+h(who)+"</b> · <span class='num'>"+h(dayTx(x.date))+"</span> · <b class='num'>"+h(ltr(paid))+"</b></p><label class='fld'><span>"+h(fxField().label)+"</span><input id='rtFx' type='number' step='any' min='0' value='"+(old>0?h(x.fx):"")+"'></label><p class='hint'>"+h(T("Only the rate changes. The money paid stays as recorded."))+"</p>",{ok:T("Save")}); const f=m.box.querySelector("#rtFx");
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); if(e.key==="Enter"&&e.target===f) m.box.querySelector("[data-ok]").click(); });
  m.box.querySelector("[data-ok]").onclick=()=>{ const fx=num(f.value); m.close(); if(fx===old) return;
    guard(async()=>{ await pcol(col).doc(id).update({fx}); x.fx=fx; if(sub) aggCache=null; const r=v=>v>0?fmt(v,4):"—"; logAct(adv?"Advance rate changed":sub?"Subcontractor payment rate changed":"Supplier payment rate changed",who+" · "+paid+" · "+r(old)+" → "+r(fx),adv?"payroll":"cash"); render(); toast(T("Saved")); }); };
  settleLive(m.box,{after:f.closest(".fld"),amt:()=>x.amount,cur:()=>x.cur,fx:f,to:st.to,text:adv?SETTLE_ADV:sub?SETTLE_SUB:SETTLE_SUP}); f.focus(); }

/* ---------------- Unpaid invoices and paying suppliers ---------------- */
const mrBalKey=b=>b.supKey+"|"+b.cur;
function renderOwed(){
  const M=mrMoney(), today=today_(); const rows=M.bal.filter(b=>b.owed>0.004||b.credit>0.004); const tot=pZ(); rows.forEach(b=>{ tot[b.cur]+=b.owed; }); const pay=mrCanPay();
  let s="<div class='toolbar'><div class='grow'><h2 class='sec-h'>"+h(T("Unpaid invoices"))+"</h2><p class='hint'>"+h(T("What is owed to each supplier. A payment goes to the oldest invoices first, unless you pay a chosen invoice."))+"</p></div>"+(canExport?"<button class='btn small ghost' data-act='mrExportOwed'>"+h(T("Export to Excel"))+"</button>":"")+"</div>";
  s+="<div class='sum-strip'><div class='"+(tot.IQD>0.5||tot.USD>0.005?"up":"")+"'><span>"+h(T("Owed to suppliers"))+"</span><b class='num'>"+h(fmtPair(tot))+"</b></div><div class='"+(rows.some(b=>b.overdue)?"up":"")+"'><span>"+h(T("Overdue"))+"</span><b class='num'>"+rows.filter(b=>b.overdue).length+"</b></div><div><span>"+h(T("Suppliers"))+"</span><b class='num'>"+rows.length+"</b></div></div>";
  if(!rows.length) s+="<div class='empty-card'><h3>"+h(T("Nothing owed"))+"</h3><p>"+h(T("Purchases marked Pay later, and invoices with an amount, appear here until they are paid."))+"</p></div>";
  s+=rows.map(b=>{ const items=b.items.map(id=>M.pay.find(x=>x.id===id)).filter(Boolean);
    return "<div class='card mr-owe"+(b.overdue?" overdue":"")+"' data-k='"+h(mrBalKey(b))+"'><div class='card-h'><div class='mr-ch'><h3>"+h(b.sup||T("Supplier not named"))+" <span class='chip muted'>"+h(curOf(b.cur))+"</span>"+(b.overdue?" <span class='chip bad'>"+h(T("Overdue"))+"</span>":"")+"</h3>"+
      (b.oldest?"<span class='muted small'>"+h(T("oldest unpaid"))+" "+h(mrDay(b.oldest))+"</span>":"")+"</div>"+(pay&&b.owed>0.004?"<button class='btn small' data-act='mrPay' data-k='"+h(mrBalKey(b))+"'>"+h(T("Pay supplier"))+"</button>":"")+"</div>"+
      "<div class='mr-ob'><div><span>"+h(T("Invoiced"))+"</span><b class='num mr-inv-d'>"+nat(b.invoiced,b.cur)+"</b></div><div><span>"+h(T("Paid"))+"</span><b class='num mr-paid'>"+nat(b.paid,b.cur)+"</b></div><div class='"+(b.owed>0.004?"up":"")+"'><span>"+h(T("Owed"))+"</span><b class='num mr-owed'>"+nat(b.owed,b.cur)+"</b></div>"+
        (b.credit>0.004?"<div><span>"+h(T("Paid in advance"))+"</span><b class='num'>"+nat(b.credit,b.cur)+"</b></div>":"")+"</div>"+
      "<details class='mr-od'><summary>"+h(T("Invoices"))+" ("+items.length+")</summary>"+items.map(x=>{ const pd=M.paid[x.id]||0, rem=M.open[x.id]||0, od=rem>0.004&&x.due&&x.due<today, pu=mrPurOf(x.pid);
        return "<div class='mr-oi"+(od?" overdue":"")+"' data-id='"+h(x.id)+"'><div class='mr-tbm'><b>"+h(pu?fmt(pu.qty,2)+" "+T(pu.unit)+" "+T(pu.mat):T("Invoice without purchase"))+"</b> <span class='muted small'>"+h(mrDay(x.date))+(x.due?" · "+h(T("pay by"))+" "+h(mrDay(x.due)):"")+"</span>"+(x.differs?" <span class='chip warn'>"+h(T("Amount differs"))+"</span>":"")+
          "<div class='small'>"+nat(x.amount,x.cur)+" · "+h(T("paid"))+" <span class='num mr-oi-paid'>"+nat(pd,x.cur)+"</span>"+(rem>0.004?" · "+h(T("owed"))+" <b class='num'>"+nat(rem,x.cur)+"</b>":" · <span class='chip ok'>"+h(T("Paid"))+"</span>")+(od?" <span class='chip bad'>"+h(T("Overdue"))+"</span>":"")+"</div></div>"+
          (pay&&rem>0.004?"<button class='btn small ghost' data-act='mrPay' data-k='"+h(mrBalKey(b))+"' data-t='"+h(x.id)+"'>"+h(T("Pay this invoice"))+"</button>":"")+"</div>"; }).join("")+"</details></div>"; }).join("");
  const miss=(purchases||[]).filter(p=>p.v&&p.invTodo).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  if(miss.length) s+="<div class='card mr-miss-card'><div class='card-h'><h3>"+h(T("Purchases missing an invoice"))+" <span class='num muted'>"+miss.length+"</span></h3></div>"+miss.map(p=>"<div class='mr-miss' data-id='"+h(p.id)+"'><div class='mr-tbm'><b>"+h(fmt(p.qty,2)+" "+T(p.unit)+" "+T(p.mat))+"</b> <span class='num'>"+nat(p.total,p.cur)+"</span><div class='small muted'>"+h(p.supplier||"—")+" · "+h(mrDay(p.date))+" · @"+h(p.by||"")+"</div></div>"+
    "<div class='btn-row'>"+(mrCanAddInv()?"<button class='btn small ghost' data-act='mrAddInv' data-id='"+h(p.id)+"'>"+h(T("Add invoice"))+"</button>":"")+(!adminViewing&&!sharedMode&&baseCanWrite?"<button class='btn small ghost' data-act='mrRemindInv' data-id='"+h(p.id)+"'>"+h(T("Remind the buyer"))+"</button>":"")+"</div></div>").join("")+"</div>";
  const pays=(MR.pays||[]).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||((b.createdAt||0)-(a.createdAt||0))).map(x=>({x,st:mrPaySettle(x,M.pay)})).filter((o,i)=>i<30||o.st.conv); // those in the other currency stay in reach for "Change rate"
  if(pays.length) s+="<div class='card mr-pays'><div class='card-h'><h3>"+h(T("Supplier payments"))+"</h3></div><div class='tbl-wrap'><table><thead><tr><th>"+h(T("Date"))+"</th><th>"+h(T("Supplier"))+"</th><th class='r'>"+h(T("Amount"))+"</th><th>"+h(T("How"))+"</th><th>"+h(T("Reference"))+"</th><th>"+h(T("By"))+"</th><th></th></tr></thead><tbody>"+
    pays.map(({x,st})=>"<tr><td class='num small'>"+h(dayTx(x.date))+"</td><td>"+h(x.sup||"")+"</td><td class='r num strong'>"+nat(x.amount,x.cur)+fxNote(x)+settleNote(x,st)+"</td><td class='small'>"+h(T(MR_METHODS[x.method]||x.method||""))+"</td><td class='small'>"+h(x.ref||"")+(x.note?" · "+h(x.note):"")+"</td><td class='small'>@"+h(x.by||"")+"</td><td class='acts'>"+(pay?rateBtn("supPays",x,st):"")+"</td></tr>").join("")+"</tbody></table></div></div>";
  return s; }
function mrPaySupplier(key,target){ if(!mrCanPay()) return; const M=mrMoney(); const b=M.bal.find(x=>mrBalKey(x)===key); if(!b) return; const x=target?M.pay.find(y=>y.id===target):null;
  const due=x?M.open[x.id]||0:b.owed; const xf=fxField();
  const body="<p class='mr-job'><b>"+h(b.sup)+"</b> · "+h(T("owed"))+" <b class='num'>"+nat(b.owed,b.cur)+"</b>"+(x?" · "+h(T("this invoice"))+" <b class='num'>"+nat(due,b.cur)+"</b>":"")+"</p>"+
    "<div class='row-fields'><label class='fld w-sm'><span>"+h(T("Amount"))+"</span><input id='spAmt' type='number' step='any' min='0' value='"+h(r2(due))+"'></label><label class='fld w-sm'><span>"+h(T("Currency"))+"</span><select id='spCur'>"+mrCurOpts(b.cur)+"</select></label>"+
      "<label class='fld w-sm'><span>"+h(xf.label)+"</span><input id='spFx' type='number' step='any' value='"+h(xf.value)+"'></label><label class='fld w-sm'><span>"+h(T("Date"))+"</span><input id='spDate' type='date' value='"+h(today_())+"'></label></div><p class='hint sp-fx'>"+h(T("Paying in the other currency? Enter the rate you agreed with the supplier."))+"</p>"+
    "<div class='row-fields'><label class='fld w-sm'><span>"+h(T("How"))+"</span><select id='spMethod'>"+Object.keys(MR_METHODS).map(k=>"<option value='"+k+"'>"+h(T(MR_METHODS[k]))+"</option>").join("")+"</select></label><label class='fld'><span>"+h(T("Reference (optional)"))+"</span><input id='spRef' placeholder='"+h(T("cheque or transfer number"))+"'></label></div>"+
    "<label class='fld'><span>"+h(T("Note (optional)"))+"</span><input id='spNote'></label><p class='hint'>"+h(T(x?"Pays this invoice first; anything extra goes to the oldest unpaid invoices.":"Goes to the oldest unpaid invoices first."))+" "+h(T("It is recorded in the cash book as money out."))+"</p>";
  const m=modalShell(T("Pay supplier"),body,{ok:T("Record payment"),wide:true}); m.box.classList.add("mr-pay-form"); const $=q=>m.box.querySelector(q);
  m.box.querySelectorAll("[data-x]").forEach(b2=>b2.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); }); $("#spAmt").focus();
  $("[data-ok]").onclick=()=>{ const amt=num($("#spAmt").value); if(!(amt>0)) return toast(T("Enter the amount"));
    const d={sup:b.sup,supKey:b.supKey,cur:normCur($("#spCur").value),amount:amt,fx:num($("#spFx").value,fxRate())||fxRate(),date:$("#spDate").value||today_(),method:$("#spMethod").value,ref:$("#spRef").value.trim(),note:$("#spNote").value.trim(),target:target||null,forCur:b.cur,by:mrBy(),createdAt:Date.now()};
    m.close(); guard(async()=>{ if(!await owedSame([["purchases",()=>true],["invoices",()=>true],["supPays",()=>true]],[purchases,MR.invs,MR.pays],(pu,iv,pa)=>{ const M=mrMoney(pu,iv,pa), b=M.bal.find(x=>mrBalKey(x)===key); return [b?num(b.owed):0,target?num(M.open[target]):0]; })) return; const r=await pcol("supPays").add(d); MR.pays.push(Object.assign({id:r.id},d)); logAct("Supplier paid",d.sup+" · "+moneyIn(d.cur,d.amount)+(d.ref?" · "+d.ref:""),"cash"); render(); toast(T("Payment recorded")); }); };
  settleLive(m.box,{after:$("#spAmt").closest(".row-fields"),amt:()=>$("#spAmt").value,cur:()=>$("#spCur").value,fx:$("#spFx"),to:b.cur,text:SETTLE_SUP}); }
function mrRemindInv(pid){ const p=mrPurOf(pid); if(!p) return;
  const text=T("Please send the invoice for this purchase:")+"\n• "+T(p.mat)+" "+fmt(p.qty,2)+" "+T(p.unit)+(p.supplier?" · "+p.supplier:"")+" · "+dayTx(p.date)+"\n"+T("Add its photo in the app: Purchases → Add invoice.");
  mrWaPrompt(T("Remind the buyer"),"@"+(p.by||""),mrPhoneOfUser(p.by),text); }
async function mrExportOwed(){
  if(!downloadsCap||!canExport) return toast(T("Downloads aren't available in this view")); if(!await xlsxLib()) return toast(T("The Excel library didn't load. Check your connection and reload."));
  const M=mrMoney(), today=today_(); const L2=LANG==="ckb"?"ckb":"ar"; const bi=x=>x+" / "+trTo(x,L2,true);
  const a=xlsBrandRows(P.name+" — "+T("Unpaid invoices")).concat([[],[bi("Supplier"),bi("Currency"),bi("Invoice"),bi("Date"),bi("Pay by"),bi("Amount"),bi("Paid"),bi("Owed"),bi("Overdue")]]);
  M.bal.forEach(b=>b.items.forEach(id=>{ const x=M.pay.find(y=>y.id===id); if(!x) return; const pd=M.paid[id]||0, rem=M.open[id]||0, pu=mrPurOf(x.pid);
    a.push([b.sup,curOf(b.cur),pu?fmt(pu.qty,2)+" "+T(pu.unit)+" "+T(pu.mat):T("Invoice without purchase"),x.date||"",x.due||"",r2(x.amount),r2(pd),rem,rem>0.004&&x.due&&x.due<today?T("Yes"):""]); }));
  M.bal.filter(b=>b.credit>0.004).forEach(b=>a.push([b.sup,curOf(b.cur),T("Paid in advance"),"","","",b.credit,"",""]));
  const b2=xlsBrandRows(P.name+" — "+T("Supplier payments")).concat([[],[bi("Date"),bi("Supplier"),bi("Currency"),bi("Amount"),bi("Exchange rate"),bi("How"),bi("Reference"),bi("By")]]);
  (MR.pays||[]).slice().sort((x,y)=>String(x.date).localeCompare(String(y.date))).forEach(x=>b2.push([x.date||"",x.sup||"",curOf(x.cur),r2(x.amount),x.fx||"",T(MR_METHODS[x.method]||x.method||""),x.ref||"",x.by||""]));
  const wb=XLSX.utils.book_new(); const w1=XLSX.utils.aoa_to_sheet(a); w1["!cols"]=[{wch:24},{wch:8},{wch:34},{wch:12},{wch:12},{wch:14},{wch:14},{wch:14},{wch:10}]; XLSX.utils.book_append_sheet(wb,w1,"Unpaid invoices");
  const w2=XLSX.utils.aoa_to_sheet(b2); w2["!cols"]=[{wch:12},{wch:24},{wch:8},{wch:14},{wch:10},{wch:14},{wch:18},{wch:14}]; XLSX.utils.book_append_sheet(wb,w2,"Supplier payments");
  try{ await downloadsCap.save({filename:safeFile(brandName()+" - "+P.name)+" - Unpaid invoices.xlsx",data:new Blob([XLSX.write(latinBook(wb),{bookType:"xlsx",type:"array"})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}); toast(T("Excel file ready")); }catch(e){ toast(T("Download was cancelled")); } }

/* ---------------- where they show ---------------- */
// the cash book: what is owed to suppliers (not yet money spent)
function mrOwedCard(){ if(!hasPerm("cash")) return ""; const M=mrMoney(); const tot=pZ(); let n=0, od=0; M.bal.forEach(b=>{ if(b.owed>0.004){ tot[b.cur]+=b.owed; n++; if(b.overdue) od++; } }); if(!n) return "";
  return "<div class='card mr-owed-card'><div class='card-h'><h3>"+h(T("Owed to suppliers"))+"</h3><button class='btn small ghost' data-act='cashView' data-v='owed'>"+h(T("Unpaid invoices"))+" →</button></div><p class='mr-owed-sum'><b class='num'>"+h(fmtPair(tot))+"</b> · "+n+" "+h(T(n===1?"supplier":"suppliers"))+(od?" · <span class='chip bad'>"+od+" "+h(T("overdue"))+"</span>":"")+"</p><p class='hint'>"+h(T("Bought on credit: it counts as money spent when the supplier is paid."))+"</p></div>"; }
{ const _rb=renderBook; renderBook=function(){ const s=_rb(), c=mrOwedCard(); if(!c) return s; const i=s.indexOf("<div class='card'>"); return i<0?s+c:s.slice(0,i)+c+s.slice(i); }; }
// the Material requests tab: a summary for people who handle money
function mrMoneyTop(){ if(mrIsSite()||!hasPerm("cash")||!isPriceRole()) return ""; const I=MR.invs||[]; const chk=I.filter(i=>!i.checked).length, ent=I.filter(mrInvEnter).length, miss=(purchases||[]).filter(p=>p.v&&p.invTodo).length;
  const M=mrMoney(); const tot=pZ(); let od=0; M.bal.forEach(b=>{ if(b.owed>0.004){ tot[b.cur]+=b.owed; if(b.overdue) od++; } }); const owed=tot.IQD>0.5||tot.USD>0.005;
  if(!chk&&!ent&&!miss&&!owed) return "";
  return "<div class='card mr-money'><div class='card-h'><h3>"+h(T("Invoices and payments"))+"</h3></div><div class='mr-ob'><div><span>"+h(T("To check"))+"</span><b class='num'>"+chk+"</b></div><div class='"+(ent?"up":"")+"'><span>"+h(T("Amount to enter"))+"</span><b class='num'>"+ent+"</b></div>"+
    "<div class='"+(miss?"up":"")+"'><span>"+h(T("Missing an invoice"))+"</span><b class='num'>"+miss+"</b></div><div class='"+(od?"up":"")+"'><span>"+h(T("Owed to suppliers"))+"</span><b class='num'>"+h(fmtPair(tot))+"</b>"+(od?"<em>"+od+" "+h(T("overdue"))+"</em>":"")+"</div></div>"+
    "<div class='btn-row'><button class='btn small' data-act='mrGoCash' data-v='inv'>"+h(T("Invoices"))+"</button><button class='btn small ghost' data-act='mrGoCash' data-v='owed'>"+h(T("Unpaid invoices"))+"</button></div></div>"; }
MR_TOP.push(mrMoneyTop);
// Documents → a folder that lists the invoice PDFs (for people who see documents and prices)
const mrInvFolderOn=()=>!mrIsSite()&&!sharedMode&&isPriceRole()&&hasPerm("docs");
{ const _rd=renderDocs; renderDocs=function(){ let s=_rd(); if(!mrInvFolderOn()) return s; const all=MR.invs||[];
  const btn="<button type='button' class='sp"+(docFolder==="Invoices"?" on":"")+"' data-act='docFolder' data-v='Invoices'>"+h(T("Invoices"))+" <span class='num muted'>"+all.length+"</span></button>";
  s=s.replace("</div><input type='search' class='doc-q'",btn+"</div><input type='search' class='doc-q'"); if(docFolder!=="Invoices") return s;
  const cut=s.indexOf("<div class='empty-card'>"); if(cut>=0) s=s.slice(0,cut);
  const q=docQ.trim().toLowerCase(); const I=all.filter(i=>!q||((i.name||"")+" "+(i.sup||"")).toLowerCase().indexOf(q)>=0).sort((a,b)=>(b.at||0)-(a.at||0));
  if(!I.length) return s+"<div class='empty-card'><h3>"+h(T("No invoices yet"))+"</h3><p>"+h(T("Invoice photos from the buyer and the storekeeper are kept here as PDFs."))+"</p></div>";
  return s+"<div class='doc-grid'>"+I.map(i=>"<div class='doc-c'><a class='doc-th' href='"+h(mrSafeUrl(i.url)||"#")+"' target='_blank' rel='noopener noreferrer'>"+docIcon({mime:"application/pdf",name:i.name,url:i.url})+"</a><div class='doc-m'><b class='notr' dir='auto' title='"+h(i.name||"")+"'>"+h(i.name||"")+"</b>"+
    "<span class='muted small'>"+h(T(i.from==="store"?"Storekeeper":"Buyer"))+" · @"+h(i.by||"")+" · "+h(mrDay(i.at))+(i.sup?" · "+h(i.sup):"")+"</span><span class='btn-row'><a class='btn small ghost' href='"+h(mrSafeUrl(i.url)||"#")+"' target='_blank' rel='noopener noreferrer'>"+h(T("Open"))+"</a></span></div></div>").join("")+"</div>"; }; }
Object.assign(ACT,{ mrInvF:d=>{ mrInvFilter=d.v; render(); }, mrInvCheck:d=>mrInvCheck(d.id), mrInvEdit:d=>mrInvEdit(d.id), mrPay:d=>mrPaySupplier(d.k,d.t||null), mrRate:d=>mrRate(d.col,d.id),
  mrRemindInv:d=>mrRemindInv(d.id), mrExportOwed:()=>mrExportOwed(), mrGoCash:d=>{ if(!tabAllowed("cash")) return; tab="cash"; cashView=d.v; render(); } });
["mrInvF","mrInvCheck","mrInvEdit","mrPay","mrRate","mrRemindInv","mrExportOwed","mrGoCash"].forEach(a=>RO_ACTS.add(a));
