s=open('actions.js').read()
def rs(o,n):
    global s
    assert s.count(o)==1,(o[:70],s.count(o)); s=s.replace(o,n)
rs('''  const mark=[[],["Prepared with BIOS BOQ. Confidential — not for redistribution."]];''','''  const L2=LANG==="ckb"?"ckb":"ar"; const tl=x=>trTo(x,L2); const bi=x=>x+" / "+tl(x);
  const mark=[[],["Prepared with BIOS BOQ. Confidential — not for redistribution."],[tl("Prepared with BIOS BOQ. Confidential — not for redistribution.")]];''')
rs('''  const sum=head.concat([["No.","Trade","Material ("+c+")","of which wastage","Labour ("+c+")","Amount ("+c+")","% of total"]]);
  trades.forEach((t,i)=>sum.push([i+1,t.trade,r2(t.mat),r2(t.wcost),r2(t.labAmt),r2(t.amt),total?r2(t.amt/total*100):0]));
  sum.push([],["","GRAND TOTAL",r2(''','''  const sum=head.concat([["No.",bi("Trade"),bi("Material")+" ("+c+")",bi("of which wastage"),bi("Labour")+" ("+c+")",bi("Amount")+" ("+c+")",bi("% of total")]]);
  trades.forEach((t,i)=>sum.push([i+1,t.trade+" / "+tl(t.trade),r2(t.mat),r2(t.wcost),r2(t.labAmt),r2(t.amt),total?r2(t.amt/total*100):0]));
  sum.push([],["",bi("GRAND TOTAL"),r2(''')
rs('''{wch:6},{wch:40},{wch:16},{wch:16},{wch:16},{wch:16},{wch:10}]''','''{wch:6},{wch:52},{wch:20},{wch:20},{wch:20},{wch:20},{wch:14}]''')
rs('''  const bill=head.concat([["Item","Description","Unit","Net qty","Waste %","Waste qty","Total qty","Material rate","Labour rate","Waste cost","Amount ("+c+")"]]);
  trades.forEach((t,ti)=>{ bill.push([String(ti+1),t.trade.toUpperCase()]); t.lines.forEach((e,i)=>bill.push([(ti+1)+"."+(i+1),e.desc,e.unit,r2(e.tq),e.wp,r2(e.wq),r2(e.gq),r2(e.rate),r2(e.lab),r2(e.wcost),r2(e.amt)])); bill.push(["","Total — "+t.trade,"","","","","","","",r2(t.wcost),r2(t.amt)],[]); });
  bill.push(["","GRAND TOTAL","","","","","","","",r2(rows.reduce((a,x)=>a+x.wcost,0)),r2(total)]);''',
'''  const bill=head.concat([[bi("Item"),"Description",tl("Description"),bi("Unit"),bi("Net qty"),bi("Waste %"),bi("Waste qty"),bi("Total qty"),bi("Material rate"),bi("Labour rate"),bi("Waste cost"),bi("Amount")+" ("+c+")"]]);
  trades.forEach((t,ti)=>{ bill.push([String(ti+1),t.trade.toUpperCase(),tl(t.trade)]); t.lines.forEach((e,i)=>bill.push([(ti+1)+"."+(i+1),e.desc,tl(e.desc),e.unit,r2(e.tq),e.wp,r2(e.wq),r2(e.gq),r2(e.rate),r2(e.lab),r2(e.wcost),r2(e.amt)])); bill.push(["","Total — "+t.trade,tl(t.trade),"","","","","","","",r2(t.wcost),r2(t.amt)],[]); });
  bill.push(["","GRAND TOTAL",tl("GRAND TOTAL"),"","","","","","","",r2(rows.reduce((a,x)=>a+x.wcost,0)),r2(total)]);''')
rs('''[{wch:7},{wch:56},{wch:6},{wch:10},{wch:8},{wch:10},{wch:10},{wch:12},{wch:12},{wch:12},{wch:15}]''','''[{wch:9},{wch:52},{wch:52},{wch:8},{wch:12},{wch:10},{wch:12},{wch:12},{wch:14},{wch:14},{wch:14},{wch:16}]''')
rs('''  const loc=[["Floor","Apartment","Room","Surface","Trade","Item","Unit",''','''  const loc=[["Floor","Apartment","Room",bi("Surface"),bi("Trade"),"Item",tl("Item"),"Unit",''')
rs('''(SURF[x.surface]||{label:"Other"}).label,x.trade,x.desc,x.unit,r2(x.q)''','''bi((SURF[x.surface]||{label:"Other"}).label),x.trade+" / "+tl(x.trade),x.desc,tl(x.desc),x.unit,r2(x.q)''')
rs('''{wch:14},{wch:14},{wch:18},{wch:16},{wch:24},{wch:48},{wch:6},''','''{wch:14},{wch:14},{wch:18},{wch:24},{wch:36},{wch:48},{wch:48},{wch:6},''')
rs('''  const pl=[["Material","Quantity","Unit","Used for"]]; purchaseList(list).forEach(e=>pl.push([e.mat,UNIT_INT''','''  const pl=[["Material",tl("Material"),bi("Quantity"),bi("Unit"),bi("Used for")]]; purchaseList(list).forEach(e=>pl.push([e.mat,tl(e.mat),UNIT_INT''')
rs('''{wch:46},{wch:12},{wch:7},{wch:60}]''','''{wch:46},{wch:46},{wch:14},{wch:12},{wch:60}]''')
rs('''(ROOM_TYPES[r.type]||ROOM_TYPES.other).label,r.lengthM''','''bi((ROOM_TYPES[r.type]||ROOM_TYPES.other).label),r.lengthM''')
# start translator at boot
rs('''async function boot(){
''','''async function boot(){
  startTranslator();
  const ls=document.getElementById("langSel"); if(ls){ ls.value=LANG; ls.addEventListener("change",()=>setLang(ls.value)); }
''')
open('actions.js','w').write(s)

h=open('shell.html').read()
def rh(o,n):
    global h
    assert h.count(o)==1,(o[:60],h.count(o)); h=h.replace(o,n)
rh('''family=Archivo:wght@600;700;800&''','''family=Archivo:wght@600;700;800&family=Noto+Sans+Arabic:wght@400;500;600;700;800&''')
rh('''  <div id="tbActions"></div>''','''  <label class="lang"><span class="sr">Language</span><select id="langSel" aria-label="Language"><option value="en">English</option><option value="ar">عربي</option><option value="ckb">کوردی</option></select></label>
  <div id="tbActions"></div>''')
css='''
/* right-to-left (Arabic, Sorani) */
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.lang select{padding:6px 8px;font-size:13px;width:auto}
[dir=rtl] body{--f-body:"Noto Sans Arabic","IBM Plex Sans",system-ui,sans-serif;--f-display:"Noto Sans Arabic","Archivo",system-ui,sans-serif}
[dir=rtl] .fld>span,[dir=rtl] th,[dir=rtl] .lbl,[dir=rtl] .kpi span,[dir=rtl] .geo-strip span,[dir=rtl] .sum-strip span,[dir=rtl] .surf-h,[dir=rtl] .bill-h td{letter-spacing:0;text-transform:none}
[dir=rtl] th{text-align:start}
[dir=rtl] .num{direction:ltr;unicode-bidi:isolate}
[dir=rtl] td.num,[dir=rtl] .r{text-align:left}
[dir=rtl] .kpi{border-left:0;border-right:1px solid var(--line);padding:0 12px}
[dir=rtl] .kpi:first-child{border-right:0;padding-right:0}
[dir=rtl] .tr.d2{padding-left:8px;padding-right:22px} [dir=rtl] .tr.d3{padding-left:8px;padding-right:40px}
[dir=rtl] .unit-card{border-left:1px solid var(--line);border-right:3px solid var(--mark)}
[dir=rtl] .bd-box{border-left:0;border-right:3px solid var(--mark);padding:4px 12px 4px 0}
[dir=rtl] .bd-box ul{padding-left:0;padding-right:18px}
[dir=rtl] .h-input{margin-left:0;margin-right:-6px}
[dir=rtl] .rate-in{margin-left:0;margin-right:auto}
[dir=rtl] .w-note{margin-left:0;margin-right:8px}
[dir=rtl] .op-chip{padding:3px 10px 3px 4px}
[dir=rtl] .legend i{margin-left:0;margin-right:8px}
[dir=rtl] .canvas-scroll,[dir=rtl] canvas{direction:ltr}
[dir=rtl] .copy-row input{direction:ltr}
[dir=rtl] .bar-v{text-align:left}
'''
rh("@media (max-width:900px){",css+"\n@media (max-width:900px){")
open('shell.html','w').write(h)

b=open('build.py').read()
if 'i18n' not in b:
    b='''import json
d=open('dict.txt').read()
open('i18n.built.js','w').write(open('i18n.js').read().replace('%%DICT%%', json.dumps(d, ensure_ascii=False).replace('<','\\\\u003c')))
'''+b.replace("[('/*CATALOG*/','catalog.js')","[('/*CATALOG*/','i18n.built.js'),('/*CATALOG2*/','catalog.js')")
    open('build.py','w').write(b)
h=open('shell.html').read().replace("/*CATALOG*/\n","/*CATALOG*/\n/*CATALOG2*/\n",1)
open('shell.html','w').write(h)
