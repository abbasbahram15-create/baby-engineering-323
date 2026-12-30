s=open('actions.js').read()
def rep(old,new):
    global s
    assert s.count(old)==1,(old[:70],s.count(old)); s=s.replace(old,new)
rep(''',
  pdfOpen:null''','')
rep('''function onImg(input){
  const file=input.files[0]; const floorId=input.dataset.floor, unitId=input.dataset.unit||null; input.value="";
  if(!file) return;''','''function loadScript(src){ return new Promise((res,rej)=>{ const sc=document.createElement("script"); sc.src=src; sc.onload=res; sc.onerror=()=>rej(new Error("Couldn't load "+src)); document.head.appendChild(sc); }); }
const PDFJS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
async function pdfToImage(file){
  if(!window.pdfjsLib){ await loadScript(PDFJS+"pdf.worker.min.js"); await loadScript(PDFJS+"pdf.min.js"); window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+"pdf.worker.min.js"; }
  const pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  let pageNo=1;
  if(pdf.numPages>1){ const f=await openModal({title:"Which page?", ok:"Open page", message:"This PDF has <b>"+pdf.numPages+"</b> pages. Pick the floor plan.", fields:[{name:"p",label:"Page number",type:"number",value:"1"}]}); if(!f) return null; pageNo=Math.min(pdf.numPages,Math.max(1,parseInt(f.p,10)||1)); }
  const page=await pdf.getPage(pageNo); const vp0=page.getViewport({scale:1});
  const vp=page.getViewport({scale:Math.min(4,2400/Math.max(vp0.width,vp0.height))});
  const cv=document.createElement("canvas"); cv.width=Math.round(vp.width); cv.height=Math.round(vp.height);
  const ctx=cv.getContext("2d"); ctx.fillStyle="#fff"; ctx.fillRect(0,0,cv.width,cv.height);
  await page.render({canvasContext:ctx,viewport:vp}).promise;
  const blob=await new Promise(r=>cv.toBlob(r,"image/png"));
  return new File([blob],file.name.replace(/\\.pdf$/i,"")+"-p"+pageNo+".png",{type:"image/png"});
}
async function onImg(input){
  let file=input.files[0]; const floorId=input.dataset.floor, unitId=input.dataset.unit||null; input.value="";
  if(!file) return;
  if(/\\.pdf$/i.test(file.name) || file.type==="application/pdf"){
    toast("Opening PDF…");
    try{ file=await pdfToImage(file); }catch(e){ console.error(e); await infoBox("Couldn't open this PDF", "The PDF reader didn't load or the file is damaged ("+h(e.message||e)+"). You can export the plan page as a PNG or JPG and upload that instead."); return; }
    if(!file) return;
  }''')
rep('''  if(typeof XLSX==="undefined"){ toast("The Excel library didn't load. Check your connection and reload."); return; }''',
'''  if(!canExport){ toast("Excel export is for the project owner and editors"); return; }
  if(typeof XLSX==="undefined"){ toast("The Excel library didn't load. Check your connection and reload."); return; }''')
rep('''  const head=[[P.name],["Client: "+(P.client||"—"),"","Location: "+(P.location||"—")],["Scope: "+scopeName,"","Date: "+new Date().toLocaleDateString()],[]];''',
'''  const head=[["BIOS BOQ — "+P.name],["Client: "+(P.client||"—"),"","Location: "+(P.location||"—")],["Scope: "+scopeName,"","Date: "+new Date().toLocaleDateString(),"","Currency: "+curCode()+" (1 USD = "+fxRate()+" IQD)"],[]];
  const mark=[[],["Prepared with BIOS BOQ. Confidential — not for redistribution."]];''')
rep('''  const sum=head.concat([["No.","Trade","Amount ("+c+")","% of total"]]);
  trades.forEach((t,i)=>sum.push([i+1,t.trade,r2(t.amt),total?r2(t.amt/total*100):0]));
  sum.push([],["","GRAND TOTAL",r2(total)]);''','''  const sum=head.concat([["No.","Trade","Material ("+c+")","of which wastage","Labour ("+c+")","Amount ("+c+")","% of total"]]);
  trades.forEach((t,i)=>sum.push([i+1,t.trade,r2(t.mat),r2(t.wcost),r2(t.labAmt),r2(t.amt),total?r2(t.amt/total*100):0]));
  sum.push([],["","GRAND TOTAL",r2(rows.reduce((a,x)=>a+x.mat,0)),r2(rows.reduce((a,x)=>a+x.wcost,0)),r2(rows.reduce((a,x)=>a+x.labAmt,0)),r2(total)]);''')
rep('''  const ws1=XLSX.utils.aoa_to_sheet(sum); ws1["!cols"]=[{wch:6},{wch:42},{wch:18},{wch:12}];''','''  const ws1=XLSX.utils.aoa_to_sheet(sum.concat(mark)); ws1["!cols"]=[{wch:6},{wch:40},{wch:16},{wch:16},{wch:16},{wch:16},{wch:10}];''')
rep('''  const bill=head.concat([["Item","Description","Unit","Quantity","Rate ("+c+")","Amount ("+c+")"]]);
  trades.forEach((t,ti)=>{ bill.push([String(ti+1),t.trade.toUpperCase()]); t.lines.forEach((e,i)=>bill.push([(ti+1)+"."+(i+1),e.desc,e.unit,r2(e.tq),r2(e.rate),r2(e.amt)])); bill.push(["","Total — "+t.trade,"","","",r2(t.amt)],[]); });
  bill.push(["","GRAND TOTAL","","","",r2(total)]);
  const ws2=XLSX.utils.aoa_to_sheet(bill); ws2["!cols"]=[{wch:7},{wch:60},{wch:7},{wch:12},{wch:12},{wch:15}];''',
'''  const bill=head.concat([["Item","Description","Unit","Net qty","Waste %","Waste qty","Total qty","Material rate","Labour rate","Waste cost","Amount ("+c+")"]]);
  trades.forEach((t,ti)=>{ bill.push([String(ti+1),t.trade.toUpperCase()]); t.lines.forEach((e,i)=>bill.push([(ti+1)+"."+(i+1),e.desc,e.unit,r2(e.tq),e.wp,r2(e.wq),r2(e.gq),r2(e.rate),r2(e.lab),r2(e.wcost),r2(e.amt)])); bill.push(["","Total — "+t.trade,"","","","","","","",r2(t.wcost),r2(t.amt)],[]); });
  bill.push(["","GRAND TOTAL","","","","","","","",r2(rows.reduce((a,x)=>a+x.wcost,0)),r2(total)]);
  const ws2=XLSX.utils.aoa_to_sheet(bill.concat(mark)); ws2["!cols"]=[{wch:7},{wch:56},{wch:6},{wch:10},{wch:8},{wch:10},{wch:10},{wch:12},{wch:12},{wch:12},{wch:15}];''')
rep('''  const loc=[["Floor","Apartment","Room","Surface","Trade","Item","Unit","Qty (one)","Repeat","Total qty","Rate","Amount","Notes"]];
  rows.forEach(x=>{ const f=F(liFloorId(x.li)), u=U(liUnitId(x.li)), r=x.li.roomId?R(x.li.roomId):null;
    loc.push([f?f.name:"",u?u.name:"",r?r.name:"(general)",(SURF[x.surface]||{label:"Other"}).label,x.trade,x.desc,x.unit,r2(x.q),x.m,r2(x.tq),r2(x.rate),r2(x.amt),x.li.details||""]); });''',
'''  const loc=[["Floor","Apartment","Room","Surface","Trade","Item","Unit","Net qty (one)","Repeat","Net qty","Waste %","Waste qty","Total qty","Material rate","Labour rate","Amount","Notes"]];
  rows.forEach(x=>{ const f=F(liFloorId(x.li)), u=U(liUnitId(x.li)), r=x.li.roomId?R(x.li.roomId):null;
    loc.push([f?f.name:"",u?u.name:"",r?r.name:"(general)",(SURF[x.surface]||{label:"Other"}).label,x.trade,x.desc,x.unit,r2(x.q),x.m,r2(x.tq),x.wp,r2(x.wq),r2(x.gq),r2(x.rate),r2(x.lab),r2(x.amt),x.li.details||""]); });''')
rep('''const wb=XLSX.utils.book_new(); const c=cur();''','''const wb=XLSX.utils.book_new(); wb.Props={Title:P.name+" BOQ",Author:"BIOS BOQ",Company:"BIOS BOQ"}; const c=curCode();''')
rep('''  const ws4=XLSX.utils.aoa_to_sheet(pl);''','''  const ws4=XLSX.utils.aoa_to_sheet(pl.concat(mark));''')
i=s.index('  const fn=(P.name||"BOQ")'); j=s.index('\n',i)
s=s[:i]+'''  const safe=x=>String(x).replace(/[^A-Za-z0-9 _.()\\u0600-\\u06FF-]/g,"_");
  const fn="BIOS BOQ - "+safe(P.name||"Project")+(boqScope==="all"?"":" - "+safe(scopeName))+".xlsx";'''+s[j:]
open('actions.js','w').write(s)

a=open('app.js').read()
old='''      "<label class='btn ghost'>Upload plan image<input type='file' accept='image/*' hidden'''
assert old in a
a=a.replace(old,'''      "<label class='btn ghost'>Upload plan image or PDF<input type='file' accept='image/*,.pdf,application/pdf' hidden''')
a=a.replace("Image: Claude reads the written dimensions, or you set the scale and trace corners.","Image or PDF: Claude reads the written dimensions, or you set the scale and trace corners.")
open('app.js','w').write(a)
