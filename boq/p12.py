a=open('app.js').read()
def ra(o,n,c=1):
    global a
    assert a.count(o)==c,(o[:80],a.count(o)); a=a.replace(o,n)
ra('''tabBtn("versions","Versions & what-if")+tabBtn("schedule","Schedule & status")+''','''tabBtn("control","Site control")+tabBtn("versions","Versions & what-if")+tabBtn("schedule","Schedule & status")+''')
ra('''  else if(tab==="schedule") s+=renderSchedule();''','''  else if(tab==="schedule") s+=renderSchedule();
  else if(tab==="control") s+=renderSiteControl();''')
ra('''  projects.forEach(p=>{
    const code=p.currency==="IQD"?"IQD":"USD"; const a=num(p.totalArea);''','''  projects.forEach(p=>{
    if(p.kind==="siteref"){ s+="<article class='proj-card site-card' data-act='openProject' data-id='"+h(p.id)+"' tabindex='0'><div class='pc-top'><span class='btn-row'><span class='chip team'>Site</span><span class='chip'>"+h(T(ROLES[p.role]||p.role||""))+"</span></span><button class='icon-btn danger' title='Remove' data-act='deleteProject' data-id='"+h(p.id)+"'>×</button></div><h3>"+h(p.name||"—")+"</h3><div class='meta'>"+h(T("Daily reports, progress and tasks"))+"</div><div class='meta small'>Updated "+fmtDate(p.updatedAt)+"</div></article>"; return; }
    const code=p.currency==="IQD"?"IQD":"USD"; const a=num(p.totalArea);''')
ra('''      "<div class='meta small'>Updated "+fmtDate(p.updatedAt)+"</div></article>";''','''      (num(p.progressPct)>0?"<div class='pc-prog'>"+bar(p.progressPct)+"<span class='num small'>"+fmt(p.progressPct,0)+"% "+h(T("done"))+"</span></div>":"")+
      "<div class='meta small'>Updated "+fmtDate(p.updatedAt)+"</div></article>";''')
open('app.js','w').write(a)

s=open('actions.js').read()
o='''const SUBCOLS=["lineItems","rooms","units","floors","versions","certs","actuals","variations","diary","deliveries","log"];'''
assert o in s
s=s.replace(o,'''const SUBCOLS=["lineItems","rooms","units","floors","versions","certs","actuals","variations","diary","deliveries","log","members","purchases","labourPay","tasks"];''')
open('actions.js','w').write(s)

f=open('features3.js').read()
o='''async function addLabourPay(){
  const locs=["pg"].concat(floors.map(f=>"f:"+f.id),units.map(u=>"u:"+u.id),rooms.map(r=>"r:"+r.id)).filter((v,i,a)=>a.indexOf(v)===i);'''
assert o in f
f=f.replace(o,'''async function addLabourPay(){
  const locs=["pg"]; floors.forEach(fl=>{ locs.push("fg:"+fl.id); units.filter(u=>u.floorId===fl.id).forEach(u=>{ locs.push("ug:"+u.id); rooms.filter(r=>r.unitId===u.id).forEach(r=>locs.push("r:"+r.id)); }); rooms.filter(r=>r.floorId===fl.id&&!r.unitId).forEach(r=>locs.push("r:"+r.id)); });''')
f+='''
// the trade schedule uses the site reports when there are any
{ const _st=schedTrades; schedTrades=function(){ const st=_st();
    if(P&&P.siteKey&&!P.__siteLoading&&!sharedMode) ensureSiteLoaded();
    if(P&&P.siteKey&&siteLoaded&&siteReports.length){ const agg=siteAgg(); const now=Date.now();
      st.forEach(x=>{ let w=0,wp=0; items.filter(li=>(li.category||"Other")===x.trade).forEach(li=>{ const a2=liAmount(li)||1; w+=a2; wp+=a2*progOf(liLoc(li),x.trade,agg); }); x.pct=w?wp/w:0; x.fromCert=false;
        x.status = x.pct>=100?"done": x.pct>0||now>=x.start ? (x.planned-x.pct>15?"late":"progress") : "notstarted"; }); }
    return st; }; }
'''
open('features3.js','w').write(f)

h=open('shell.html').read()
assert "/*FEATURES2*/\n" in h
h=h.replace("/*FEATURES2*/\n","/*FEATURES2*/\n/*FEATURES3*/\n",1)
css=r'''
/* ---------- v8 site control ---------- */
.pbar{display:inline-block;flex:1 1 90px;min-width:60px;height:10px;background:var(--surface-2);border:1px solid var(--line);border-radius:6px;overflow:hidden;vertical-align:middle}
.pbar i{display:block;height:100%;background:var(--c1);border-radius:5px;transition:width .6s cubic-bezier(.2,.7,.2,1)}
.pbar.spent i{background:var(--c2)} .pbar.over i{background:var(--danger)}
.sc-seg{flex-wrap:wrap;max-width:100%} .sc-seg button{white-space:nowrap}
.sc-hero{align-items:center}
.sc-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;flex:1;min-width:0}
.sc-kpis>div{display:flex;flex-direction:column;gap:2px;min-width:0} .sc-kpis span{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:600}
.sc-kpis b{font-size:18px;font-weight:500;overflow-wrap:anywhere} .sc-kpis em{font-style:normal;font-size:11.5px;color:var(--muted)}
.ctree td{vertical-align:middle} .ct-bar{min-width:150px} .ct-bar{display:flex;gap:8px;align-items:center} .ct-bar .num{font-size:12px;min-width:46px;text-align:end}
.ctree tr.d0 td{font-weight:700;background:var(--surface-2)} .ctree tr.d1 .ct-n{padding-inline-start:14px} .ctree tr.d2 .ct-n{padding-inline-start:30px} .ctree tr.d3 .ct-n{padding-inline-start:46px}
.ctree tr.flr td{font-weight:600;border-top:2px solid var(--line)} .ctree tr.apt .ct-n::before{content:"APT";font:500 9px var(--f-mono);background:var(--mark);color:var(--mark-ink);padding:1px 4px;border-radius:3px;margin-inline-end:6px}
.ctree tr.gen .ct-n{color:var(--muted);font-style:italic} .ctree tr.rm .ct-n::before{content:"";display:inline-block;width:6px;height:6px;border:1.5px solid var(--muted);border-radius:1px;margin-inline-end:7px}
.bar-row .pbar{height:10px}
.pc-prog{display:flex;gap:8px;align-items:center;margin-top:4px}
.site-card{border-inline-start:3px solid var(--mark)}
.role-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin:8px 0 14px}
.role-c{border:1px solid var(--line);border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:3px;font-size:12.5px} .role-c span{color:var(--muted)}
.code-big{font-size:34px;font-weight:600;letter-spacing:.3em;text-align:center;padding:10px;background:var(--surface-2);border-radius:8px;margin:6px 0}
#codeMsg{font-family:var(--f-mono);font-size:12px}
.wage-grid{display:flex;flex-wrap:wrap;gap:10px}
.rep.rejected{opacity:.6;border-style:dashed}
.rep-sec{margin:6px 0} .rep-sec ul{margin:4px 0;padding-inline-start:18px} .rep-sec li{margin:2px 0;font-size:13px}
.g-bar.late{border-color:var(--danger);background:color-mix(in srgb,var(--danger) 18%,var(--surface))} .g-bar.late i{background:var(--danger)}
.rf-trade,.rf-mat,.rf-l{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:8px 0;border-bottom:1px dashed var(--line)}
.rf-trade>div:first-child,.rf-mat>div:first-child{flex:1 1 220px;min-width:0}
.rf-pct{display:flex;gap:6px;align-items:center;flex:1 1 260px} .rf-pct input[type=range]{flex:1;accent-color:var(--accent);padding:0} .rf-pct input[type=number]{width:64px}
.rf-q{display:flex;gap:6px;align-items:center} .rf-q input{width:96px;font-size:15px;text-align:center} .rf-q input.u{width:70px;font-size:13px}
.rf-mat>input{flex:1 1 200px}
.rf-l span:first-child{flex:1 1 180px} .rf-l input{width:70px}
.wk{max-width:760px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.wk-head{display:flex;gap:16px;align-items:center} .wk-head h2{font-size:22px}
.wk-big{border:0;width:100%}
.wk-row{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)} .wk-row span:first-child{flex:0 0 40%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .wk-row b{min-width:40px;text-align:end}
.wk-row.d0{font-weight:700} .wk-row.d1 span:first-child{padding-inline-start:12px;font-weight:600} .wk-row.d2 span:first-child{padding-inline-start:26px} .wk-row.d3 span:first-child{padding-inline-start:40px;font-size:13px}
.sc-start{max-width:640px;margin:0 auto}
@media (max-width:700px){ .sc-kpis{grid-template-columns:repeat(2,minmax(0,1fr))} .ct-bar{min-width:120px} }
'''
h=h.replace("@media (max-width:900px){",css+"\n@media (max-width:900px){",1)
open('shell.html','w').write(h)
b=open('build.py').read()
if 'features3' not in b:
    b=b.replace("('/*FEATURES2*/','features2.js')","('/*FEATURES2*/','features2.js'),('/*FEATURES3*/','features3.js')"); open('build.py','w').write(b)
