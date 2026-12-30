s=open('actions.js').read()
def rs(o,n,c=1):
    global s
    assert s.count(o)==c,(o[:80],s.count(o)); s=s.replace(o,n)
rs('''    else if((c===1||c===3) && (cur.type==="TEXT"||cur.type==="MTEXT")) cur.text+=v;
  }''','''    else if((c===1||c===3) && (cur.type==="TEXT"||cur.type==="MTEXT")) cur.text+=v;
    else if(c===2 && cur.type==="INSERT") cur.block=v;
  }''')
rs('''  const segs=[], polys=[], texts=[];
  ents.forEach(e=>{
    if(e.type==="LINE" && e.pts.length>=2) segs.push([e.pts[0],e.pts[1]]);''','''  const segs=[], polys=[], texts=[], inserts=[], wallLen={};
  const WALL_RE=/wall|جدار|حائط|دیوار|^a-?wal/i;
  const addSeg=(a,b,layer)=>{ segs.push([a,b]); if(WALL_RE.test(layer||"")) wallLen[layer]=(wallLen[layer]||0)+Math.hypot(b[0]-a[0],b[1]-a[1]); };
  ents.forEach(e=>{
    if(e.type==="INSERT" && e.pts.length) inserts.push({pos:e.pts[0],name:e.block||"",layer:e.layer});
    if(e.type==="LINE" && e.pts.length>=2) addSeg(e.pts[0],e.pts[1],e.layer);''')
rs('''      for(let i=0;i<pts.length-1;i++) segs.push([pts[i],pts[i+1]]);''','''      for(let i=0;i<pts.length-1;i++) addSeg(pts[i],pts[i+1],e.layer);''')
rs('''      if(closed && pts.length>=3){ segs.push([pts[pts.length-1],pts[0]]); polys.push({points:pts,layer:e.layer}); }''','''      if(closed && pts.length>=3){ addSeg(pts[pts.length-1],pts[0],e.layer); if(!WALL_RE.test(e.layer)) polys.push({points:pts,layer:e.layer}); }''')
rs('''    p.label = inside ? best : null; });''','''    p.label = inside ? best : null;
    // room height from a label inside the room ("H=3.00", "H 3000") or the layer name ("ROOM-H3000")
    const hs=[p.layer].concat(texts.filter(t=>pip(t.pos,p.points)).map(t=>t.text)).join(" ").match(/\\bH\\s*[=:_-]?\\s*(\\d+(?:\\.\\d+)?)/i);
    if(hs){ const v=parseFloat(hs[1]); p.hRaw=v; }
  });''')
rs('''  return {segs, polys, texts, insunits};''','''  return {segs, polys, texts, insunits, inserts, wallLen};''')
# tracer: scale + openings
rs('''  const polys=parsed.polys.map(p=>{ const pts=p.points.map(q=>[q[0]*k,q[1]*k]); return {points:pts,label:p.label,layer:p.layer,area:polyArea(pts),accepted:false}; })
    .filter(p=>p.area>0.5 && p.area<5000).sort((a,b)=>b.area-a.area);''','''  const DOOR_RE=/door|^dr|^d[-_ ]?\\d|باب|دەرگا|دەرگە/i, WIN_RE=/win|wnd|^w[-_ ]?\\d|شباك|نافذة|پەنجەرە/i;
  const ins=(parsed.inserts||[]).map(x=>{ const kind=DOOR_RE.test(x.name)||DOOR_RE.test(x.layer)?"door":WIN_RE.test(x.name)||WIN_RE.test(x.layer)?"window":null;
    const nm=(x.name.match(/(\\d{2,4})/)||[])[1]; let w=nm?parseFloat(nm):0; w = w>=500?w/1000 : w>=50?w/100 : 0;
    return kind?{kind,pos:[x.pos[0]*k,x.pos[1]*k],w}:null; }).filter(Boolean);
  const distSeg=(p,a,b)=>{ const dx=b[0]-a[0],dy=b[1]-a[1]; const L=dx*dx+dy*dy; let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0; t=Math.max(0,Math.min(1,t)); return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy); };
  const polys=parsed.polys.map(p=>{ const pts=p.points.map(q=>[q[0]*k,q[1]*k]);
      const near=ins.filter(o=>pip(o.pos,pts) || pts.some((a,i)=>distSeg(o.pos,a,pts[(i+1)%pts.length])<0.4));
      const ops=[]; const grp=(kind,dw,dh)=>{ const g={}; near.filter(o=>o.kind===kind).forEach(o=>{ const w=o.w||dw; g[w]=(g[w]||0)+1; }); Object.keys(g).forEach(w=>ops.push({kind,widthM:num(w),heightM:dh,sillM:kind==="window"?0.9:0,count:g[w]})); };
      grp("door",0.9,2.1); grp("window",1.2,1.2);
      let h=null; if(p.hRaw){ h = p.hRaw>20 ? p.hRaw/1000 : p.hRaw; if(h<2||h>8) h=null; }
      return {points:pts,label:p.label,layer:p.layer,area:polyArea(pts),accepted:false,ops,h}; })
    .filter(p=>p.area>0.5 && p.area<5000).sort((a,b)=>b.area-a.area);
  const wallLen={}; Object.keys(parsed.wallLen||{}).forEach(l=>wallLen[l]=parsed.wallLen[l]*k);''')
rs('''segs:parsed.segs.map(s=>[[s[0][0]*k,s[0][1]*k],[s[1][0]*k,s[1][1]*k]]),polys,layers,layer:"all",mode:"idle",pts:[]};''','''segs:parsed.segs.map(s=>[[s[0][0]*k,s[0][1]*k],[s[1][0]*k,s[1][1]*k]]),polys,layers,layer:"all",mode:"idle",pts:[],wallLen,nIns:ins.length};''')
rs('''async function roomFromPoly(name, pts, source){''','''async function roomFromPoly(name, pts, source, poly){''')
rs('''    wallHeightM:num(P.wallHeightDefault,2.8),polygon:pts.map(p=>[r2(p[0]*1000)/1000,r2(p[1]*1000)/1000]),openings:[],source});''','''    wallHeightM:(poly&&poly.h)||num(P.wallHeightDefault,2.8),polygon:pts.map(p=>[r2(p[0]*1000)/1000,r2(p[1]*1000)/1000]),openings:(poly&&poly.ops)?poly.ops.map(o=>Object.assign({},o)):[],source});''')
rs('''p.accepted=true; await roomFromPoly(f.name.trim(),p.points,"cad");''','''p.accepted=true; await roomFromPoly(f.name.trim(),p.points,"cad",p);''')
rs('''const id=await roomFromPoly(p.label||("Room "+(++n)),p.points,"cad");''','''const id=await roomFromPoly(p.label||("Room "+(++n)),p.points,"cad",p);''')
rs('''return "<div class='det-i'><span>"+h(p.label||"Unnamed")+" <span class='muted num'>"+fmt(p.area,2)+" m²</span></span>"''','''const dn=p.ops.filter(o=>o.kind==="door").reduce((a,o)=>a+o.count,0), wn=p.ops.filter(o=>o.kind==="window").reduce((a,o)=>a+o.count,0);
            return "<div class='det-i'><span>"+h(p.label||"Unnamed")+" <span class='muted num'>"+fmt(p.area,2)+" m²"+(dn||wn?" · "+dn+"D "+wn+"W":"")+(p.h?" · H "+fmt(p.h,2):"")+"</span></span>"''')
# walls panel under detected list: insert before closing of canvas-wrap
rs('''      s+="</div>";
      host.innerHTML=s; bindCanvas(); return;''','''      s+="</div>";
      const wl=Object.keys(t.wallLen||{}).filter(l=>t.wallLen[l]>1);
      if(wl.length) s+="<div class='walls-box'><b>Walls found in the CAD file</b> "+wl.map(l=>"<span class='chip'>"+h(l)+": "+fmt(t.wallLen[l],1)+" m</span>").join(" ")+" <button class='btn small' data-act='cadWalls'>Add block walls from these lines</button></div>";
      if(t.nIns) s+="<p class='hint'>"+t.nIns+" "+h(T("door and window blocks were matched to rooms."))+"</p>";
      host.innerHTML=s; bindCanvas(); return;''')
rs('''  acceptPoly:d=>acceptPoly(parseInt(d.i,10)), acceptAll,''','''  acceptPoly:d=>acceptPoly(parseInt(d.i,10)), acceptAll, cadWalls,''')
# cadWalls function
rs('''async function acceptAll(){''','''async function cadWalls(){
  const t=tracer; const wl=Object.keys(t.wallLen).filter(l=>t.wallLen[l]>1);
  const opts=["m_block20","m_block15","m_block10","m_solid","m_aac","m_brick","m_part"].map(id=>({value:id,label:CAT_BY_ID[id].name}));
  const f=await openModal({title:"Add block walls from CAD", ok:"Add walls", message:"Walls are usually drawn as two lines (both faces), so the wall length is half the total line length.", fields:[
    {name:"layer",label:"Wall layer",type:"select",value:wl[0],options:wl.map(l=>({value:l,label:l+" — "+fmt(t.wallLen[l],1)+" m"}))},
    {name:"half",label:"Lines drawn",type:"select",value:"2",options:[{value:"2",label:"Two lines per wall (divide by 2)"},{value:"1",label:"One centre line per wall"}]},
    {name:"item",label:"Wall type",type:"select",value:"m_block20",options:opts},
    {name:"hh",label:"Wall height (m) — blank uses default wall height",type:"number",step:"0.05"}]});
  if(!f) return;
  const len=r2(t.wallLen[f.layer]/(f.half==="2"?2:1)); const it=CAT_BY_ID[f.item];
  const target={floorId:tracerTarget.floorId,unitId:tracerTarget.unitId||null};
  const d=newItemData(it,{len,hh:f.hh||""},target); d.details=T("From CAD layer")+" "+f.layer;
  d.quantity=liQty(d); d.total=r2(d.quantity*d.unitCost); await saveItem(d); await refreshTotals(); render(); toast(fmt(len,1)+" m "+T("of wall added"));
}
async function acceptAll(){''')
open('actions.js','w').write(s)
