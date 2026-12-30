f=open('features3.js').read()
def rf(o,n):
    global f
    assert f.count(o)==1,(o[:80],f.count(o)); f=f.replace(o,n)
# materials per trade at a place
rf('''function estMatsAt(rl){ const map=new Map(); items.filter(li=>liLoc(li)===rl).forEach(li=>liBreakdown(li,liGross(li)).forEach(b=>{ const k=matKey(b[0],b[1]); const e=map.get(k)||{mat:b[0],unit:b[1],qty:0}; e.qty+=b[2]; map.set(k,e); })); return [...map.values()]; }''',
'''function estMatsAt(rl){ const map=new Map(); items.filter(li=>liLoc(li)===rl).forEach(li=>{ const tr=li.category||"Other"; liBreakdown(li,liGross(li)).forEach(b=>{ const k=tr+"|"+matKey(b[0],b[1]); const e=map.get(k)||{trade:tr,mat:b[0],unit:b[1],qty:0}; e.qty+=b[2]; map.set(k,e); }); }); return [...map.values()]; }''')
rf('''mats:estMatsAt(rl).map(m=>({mat:m.mat,unit:m.unit,qty:r2(m.qty)}))}; });''','''mats:estMatsAt(rl).map(m=>({trade:m.trade,mat:m.mat,unit:m.unit,qty:r2(m.qty)}))}; });''')
# form: recommendation follows the progress change of the trade
rf('''    s+="<h4 class='sub-h'>"+h(T(role==="storekeeper"?"Materials handed out to this place":"Materials used today"))+"</h4><p class='hint'>"+h(T("The box shows what the estimate still expects here. Change it to the real amount, or 0 if none was used today."))+"</p>";
    s+=ms.length?ms.map((x,i)=>{ const u=ctx.used(rl,matKey(x.mat,x.unit)); const rem=Math.max(0,x.qty-u); const rec=UNIT_INT[x.unit]?Math.ceil(rem-1e-9):r2(rem);
      return "<div class='rf-mat'><div><b>"+h(x.mat)+"</b><div class='muted small num'>"+h(T("estimate"))+" "+qtyOut(x.qty,x.unit)+" "+h(x.unit)+" · "+h(T("used so far"))+" "+qtyOut(u,x.unit)+"</div></div><div class='rf-q'><input type='number' min='0' step='any' value='"+h(rec)+"' data-mq='"+i+"' data-rec='"+h(rec)+"' aria-label='"+h(x.mat)+"'><span>"+h(x.unit)+"</span></div></div>"; }).join(""):"<p class='hint'>"+h(T("No estimated materials here."))+"</p>";''',
'''    s+="<h4 class='sub-h'>"+h(T(role==="storekeeper"?"Materials handed out to this place":"Materials used today"))+"</h4><p class='hint'>"+h(T(role==="storekeeper"?"Enter what you handed out today. The estimate and what was already used are shown for each material.":"Each box suggests what the estimate expects for the progress you entered above. Change it to the real amount."))+"</p>";
    s+=ms.length?ms.map((x,i)=>{ const u=ctx.used(rl,matKey(x.mat,x.unit));
      return "<div class='rf-mat'><div><b>"+h(x.mat)+"</b> <span class='muted small'>"+h(x.trade||"")+"</span><div class='muted small num'>"+h(T("estimate"))+" "+qtyOut(x.qty,x.unit)+" "+h(x.unit)+" · "+h(T("used so far"))+" "+qtyOut(u,x.unit)+"</div></div><div class='rf-q'><input type='number' min='0' step='any' value='0' data-mq='"+i+"' data-rec='0' aria-label='"+h(x.mat)+"'><span>"+h(x.unit)+"</span></div></div>"; }).join(""):"<p class='hint'>"+h(T("No estimated materials here."))+"</p>";''')
rf('''    $("#rfBody").querySelectorAll("[data-pt]").forEach(r=>r.addEventListener("input",()=>{ $("#rfBody").querySelector("[data-pn='"+r.dataset.pt+"']").value=r.value; }));
    $("#rfBody").querySelectorAll("[data-pn]").forEach(r=>r.addEventListener("input",()=>{ $("#rfBody").querySelector("[data-pt='"+r.dataset.pn+"']").value=r.value; }));''',
'''    const trs=showWork?ctx.trades(rl):[];
    const recalc=()=>{ ms.forEach((x,i)=>{ const el=$("#rfBody").querySelector("[data-mq='"+i+"']"); if(!el||el.dataset.dirty) return; const ti=trs.findIndex(t=>t.trade===x.trade); if(ti<0) return;
        const now=num(($("#rfBody").querySelector("[data-pn='"+ti+"']")||{}).value), cur=ctx.prog(rl,x.trade); const q=Math.max(0,x.qty*(now-cur)/100); const rec=UNIT_INT[x.unit]?Math.ceil(q-1e-9):r2(q); el.value=rec; el.dataset.rec=rec; }); };
    $("#rfBody").querySelectorAll("[data-mq]").forEach(el=>el.addEventListener("input",()=>{ el.dataset.dirty="1"; }));
    $("#rfBody").querySelectorAll("[data-pt]").forEach(r=>r.addEventListener("input",()=>{ $("#rfBody").querySelector("[data-pn='"+r.dataset.pt+"']").value=r.value; recalc(); }));
    $("#rfBody").querySelectorAll("[data-pn]").forEach(r=>r.addEventListener("input",()=>{ $("#rfBody").querySelector("[data-pt='"+r.dataset.pn+"']").value=r.value; recalc(); }));''')
# materials table: estMatsAt entries now per trade; the sum-by-material code uses matKey only → fine. expected-by-now: use each trade's own progress
rf('''  reportLocs().forEach(rl=>{ const tr=tradesAt(rl); const w=tr.reduce((a,t)=>a+t.amt,0)||1; const p=tr.reduce((a,t)=>a+t.amt*progOf(rl,t.trade,agg),0)/w; estMatsAt(rl).forEach(x=>{ const e=est.get(matKey(x.mat,x.unit)); e.estDone+=x.qty*p/100; }); });''',
'''  reportLocs().forEach(rl=>{ estMatsAt(rl).forEach(x=>{ const e=est.get(matKey(x.mat,x.unit)); e.estDone+=x.qty*progOf(rl,x.trade,agg)/100; }); });''')
# allMats for deliveries: dedupe by mat|unit (already via map key)
open('features3.js','w').write(f)
