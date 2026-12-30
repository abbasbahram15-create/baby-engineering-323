/* ============================================================
   v3.2 — IFC READER (Revit → File → Export → IFC, IFC 2x3 or IFC4). IFC is a text format (STEP): one entity per
   statement, "#id=TYPE(arguments);". Read here: levels (IfcBuildingStorey), rooms (IfcSpace: number, name, outline,
   height), walls (centre line from the Axis + thickness from the material layers, else from the body), doors and
   windows (size, sill, host wall, place along it), zones (IfcZone → apartments). Units converted to metres, the site's
   turn (true north) dropped, the whole model moved to start at 0,0. Pure: no DOM, no app state (it runs in a Worker).
   ============================================================ */
function ifcCoreFactory(root){
const ID={X:[1,0,0],Y:[0,1,0],Z:[0,0,1],o:[0,0,0]};
const v3=a=>[+(a&&a[0])||0,+(a&&a[1])||0,+(a&&a[2])||0];
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm3=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };
// a placement: axes X, Y, Z and origin o; a point p in it is o + X·p.x + Y·p.y + Z·p.z
const ap=(M,p)=>{ const z=p[2]||0; return [M.o[0]+M.X[0]*p[0]+M.Y[0]*p[1]+M.Z[0]*z,M.o[1]+M.X[1]*p[0]+M.Y[1]*p[1]+M.Z[1]*z,M.o[2]+M.X[2]*p[0]+M.Y[2]*p[1]+M.Z[2]*z]; };
const apv=(M,v)=>{ const z=v[2]||0; return [M.X[0]*v[0]+M.Y[0]*v[1]+M.Z[0]*z,M.X[1]*v[0]+M.Y[1]*v[1]+M.Z[1]*z,M.X[2]*v[0]+M.Y[2]*v[1]+M.Z[2]*z]; };
const compose=(P,M)=>({X:apv(P,M.X),Y:apv(P,M.Y),Z:apv(P,M.Z),o:ap(P,M.o)});
const area2=o=>{ let s=0; for(let i=0;i<o.length;i++){ const a=o[i], b=o[(i+1)%o.length]; s+=a[0]*b[1]-b[0]*a[1]; } return s/2; };
const R6=v=>Math.round(v*1e6)/1e6;

/* ---------- 1. the statements: id → {t: type, s: argument text}; arguments are parsed only when used ---------- */
function index(text,onProgress){
  const ents=new Map(), n=text.length; let i=text.indexOf("DATA;");
  if(i<0||text.indexOf("ISO-10303-21")<0) throw new Error("This is not an IFC file. In Revit: File → Export → IFC.");
  const step=Math.max(65536,Math.floor(n/40)); let next=i+step, cmt=text.indexOf("/*",i);
  while(i<n){ const h=text.indexOf("#",i); if(h<0) break;
    if(cmt>=0&&cmt<i) cmt=text.indexOf("/*",i);
    if(cmt>=0&&cmt<h){ const e=text.indexOf("*/",cmt+2); i=e<0?n:e+2; cmt=text.indexOf("/*",i); continue; }   // a comment between statements
    let j=h+1; while(j<n){ const c=text.charCodeAt(j); if(c<48||c>57) break; j++; }
    let k=j; while(k<n&&text.charCodeAt(k)<=32) k++;
    if(j===h+1||text[k]!=="="){ i=h+1; continue; }
    k++; while(k<n&&text.charCodeAt(k)<=32) k++;
    let p=k; while(p<n&&text[p]!=="("&&text[p]!==";") p++;
    let q=p, str=false; for(;q<n;q++){ const c=text.charCodeAt(q); if(str){ if(c===39){ if(text.charCodeAt(q+1)===39) q++; else str=false; } } else if(c===39) str=true; else if(c===59) break; }
    const close=text.lastIndexOf(")",q);
    if(text[p]==="("&&close>p) ents.set(+text.slice(h+1,j),{id:+text.slice(h+1,j),t:text.slice(k,p).trim().toUpperCase(),s:text.slice(p+1,close),a:null});
    i=q+1; if(onProgress&&i>=next){ onProgress(Math.min(0.6,i/n*0.6)); next=i+step; } }
  return ents; }
// strings: '' is a quote; \X2\hhhh…\X0\ is unicode, \X\hh one byte, \S\c an upper-half letter
function decodeStr(s){ if(s.indexOf("\\")<0) return s;
  return s.replace(/\\X2\\([0-9A-F]+)\\X0\\/gi,(m,hx)=>{ let o=""; for(let i=0;i+3<hx.length;i+=4) o+=String.fromCharCode(parseInt(hx.slice(i,i+4),16)); return o; })
    .replace(/\\X\\([0-9A-F]{2})/gi,(m,hx)=>String.fromCharCode(parseInt(hx,16))).replace(/\\S\\(.)/g,(m,c)=>String.fromCharCode(c.charCodeAt(0)+128)).replace(/\\\\/g,"\\"); }
// arguments: #12 → {r:12}, 'text' → "text", 1.5 → 1.5, $ and * → null, .ENUM. → {e:"ENUM"}, (…) → […], TYPE(…) → {t:"TYPE", v:[…]}
function parseArgs(s){ let i=0; const n=s.length;
  const skip=()=>{ while(i<n&&s.charCodeAt(i)<=32) i++; };
  function val(){ skip(); const c=s[i];
    if(c==="#"){ let j=i+1; while(j<n&&s.charCodeAt(j)>=48&&s.charCodeAt(j)<=57) j++; const r={r:+s.slice(i+1,j)}; i=j; return r; }
    if(c==="'"){ let j=i+1, out=""; for(;j<n;j++){ if(s[j]==="'"){ if(s[j+1]==="'"){ out+="'"; j++; } else break; } else out+=s[j]; } i=j+1; return decodeStr(out); }
    if(c==="("){ i++; const arr=[]; skip(); if(s[i]===")"){ i++; return arr; } for(;;){ arr.push(val()); skip(); if(s[i]===","){ i++; continue; } if(s[i]===")") i++; break; } return arr; }
    if(c==="$"||c==="*"){ i++; return null; }
    if(c==="."){ const j=s.indexOf(".",i+1); const e=s.slice(i+1,j<0?n:j); i=j<0?n:j+1; return {e}; }
    if(c==="-"||c==="+"||(c>="0"&&c<="9")){ let j=i+1; while(j<n&&/[0-9.eE+\-]/.test(s[j])) j++; const v=parseFloat(s.slice(i,j)); i=j; return v; }
    if(c&&/[A-Za-z]/.test(c)){ let j=i; while(j<n&&/[A-Za-z0-9_]/.test(s[j])) j++; const t=s.slice(i,j).toUpperCase(); i=j; skip(); return {t,v:s[i]==="("?val():null}; }
    i++; return null; }
  const out=[]; skip(); if(i>=n) return out; for(;;){ out.push(val()); skip(); if(s[i]===","){ i++; continue; } break; } return out; }

/* ---------- 2. the model ---------- */
function ifcParse(text,onProgress){
  text=String(text||""); const ents=index(text,onProgress);
  const sch=/FILE_SCHEMA\s*\(\s*\(\s*'([^']+)'/i.exec(text), schema=sch?sch[1].toUpperCase():"";
  const E=id=>{ const e=ents.get(id); if(!e) return null; if(!e.a) e.a=parseArgs(e.s); return e; };
  const ref=x=>x&&typeof x==="object"&&x.r!=null?E(x.r):null, refs=x=>Array.isArray(x)?x.map(ref).filter(Boolean):[];
  const byType=new Map(); ents.forEach(e=>{ let l=byType.get(e.t); if(!l) byType.set(e.t,l=[]); l.push(e.id); });
  const all=t=>(byType.get(t)||[]).map(E);
  const prog=f=>{ if(onProgress) onProgress(f); };
  // units: the project's length unit (mm, m, ft …) and plane angle unit (radian, degree)
  const unitScale=u=>{ if(!u) return 1;
    if(u.t==="IFCSIUNIT"){ const pf={EXA:1e18,PETA:1e15,TERA:1e12,GIGA:1e9,MEGA:1e6,KILO:1e3,HECTO:100,DECA:10,DECI:0.1,CENTI:0.01,MILLI:0.001,MICRO:1e-6,NANO:1e-9}; return (u.a[2]&&pf[u.a[2].e])||1; }
    if(u.t==="IFCCONVERSIONBASEDUNIT"){ const m=ref(u.a[3]); if(!m) return 1; const vc=m.a[0], v=vc&&vc.v?+vc.v[0]:+vc; return (v||1)*unitScale(ref(m.a[1])); }
    return 1; };
  let scale=1, angle=1; const proj=all("IFCPROJECT")[0], ua=proj&&ref(proj.a[8]);
  refs(ua&&ua.a[0]).forEach(u=>{ const ty=u.a[1]&&u.a[1].e; if(ty==="LENGTHUNIT") scale=unitScale(u); else if(ty==="PLANEANGLEUNIT") angle=unitScale(u); });
  const pt=e=>e&&e.t==="IFCCARTESIANPOINT"?v3(e.a[0]):[0,0,0], dir=e=>e&&e.t==="IFCDIRECTION"?v3(e.a[0]):null;
  function a2p(e){ if(!e) return ID;
    if(e.t==="IFCAXIS2PLACEMENT2D"){ const o=pt(ref(e.a[0])), x=dir(ref(e.a[1]))||[1,0,0], X=norm3([x[0],x[1],0]); return {X,Y:[-X[1],X[0],0],Z:[0,0,1],o}; }
    const o=pt(ref(e.a[0])), Z=norm3(dir(ref(e.a[1]))||[0,0,1]); let X=dir(ref(e.a[2]))||(Math.abs(Z[0])<0.9?[1,0,0]:[0,1,0]);
    const k=dot3(X,Z); X=norm3([X[0]-Z[0]*k,X[1]-Z[1]*k,X[2]-Z[2]*k]); return {X,Y:cross3(Z,X),Z,o}; }
  const plMemo=new Map();
  function placement(e){ if(!e) return ID; if(plMemo.has(e.id)) return plMemo.get(e.id); let M=ID;
    if(e.t==="IFCLOCALPLACEMENT"){ const rel=a2p(ref(e.a[1])), par=ref(e.a[0]); M=par?compose(placement(par),rel):{X:[1,0,0],Y:[0,1,0],Z:[0,0,1],o:rel.o}; }   // the outermost turn (true north) is dropped
    plMemo.set(e.id,M); return M; }
  function reps(prod,ident){ const pds=ref(prod.a[6]), out=[]; refs(pds&&pds.a[2]).forEach(r=>{ if(r.t==="IFCSHAPEREPRESENTATION"&&String(r.a[1]||"").toLowerCase()===ident) refs(r.a[3]).forEach(i=>out.push(i)); }); return out; }
  // curves → points (a circle arc becomes short straight pieces, 15° each)
  function arc(e){ const c=ref(e.a[0]); if(!c||(c.t!=="IFCCIRCLE"&&c.t!=="IFCELLIPSE")) return []; const M=a2p(ref(c.a[0])), r=+c.a[1]||0, r2=c.t==="IFCELLIPSE"?+c.a[2]||r:r; if(!(r>0)) return [];
    const ang=t=>{ let pv=null, cp=null; (t||[]).forEach(x=>{ if(x&&x.t==="IFCPARAMETERVALUE") pv=+x.v[0]; else if(x&&x.r!=null) cp=pt(E(x.r)); });
      if(cp&&(pv==null||(e.a[4]&&e.a[4].e==="CARTESIAN"))){ const v=sub3(cp,M.o); return Math.atan2(dot3(v,M.Y)/r2,dot3(v,M.X)/r); } return (pv||0)*angle; };
    let a0=ang(e.a[1]), a1=ang(e.a[2]); if(!(e.a[3]&&e.a[3].e==="F")){ while(a1<=a0) a1+=2*Math.PI; } else { while(a1>=a0) a1-=2*Math.PI; }
    const n=Math.max(2,Math.ceil(Math.abs(a1-a0)/(Math.PI/12))), out=[]; for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; out.push(ap(M,[r*Math.cos(a),r2*Math.sin(a),0])); } return out; }
  function curve(e,depth){ if(!e||depth>8) return [];
    if(e.t==="IFCPOLYLINE") return refs(e.a[0]).map(pt);
    if(e.t==="IFCTRIMMEDCURVE") return arc(e);
    if(e.t==="IFCINDEXEDPOLYCURVE"){ const pl=ref(e.a[0]); return pl&&Array.isArray(pl.a[0])?pl.a[0].map(v3):[]; }
    if(e.t==="IFCCOMPOSITECURVE"){ const out=[]; refs(e.a[0]).forEach(seg=>{ let ps=curve(ref(seg.a[2]),depth+1); if(seg.a[1]&&seg.a[1].e==="F") ps=ps.slice().reverse();
        ps.forEach(p=>{ const q=out[out.length-1]; if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>1e-9) out.push(p); }); }); return out; }
    return []; }
  const closed=ps=>{ if(ps.length>1){ const a=ps[0], b=ps[ps.length-1]; if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-9) ps=ps.slice(0,-1); } return ps; };
  function profile(e){ if(!e) return [];
    if(e.t==="IFCARBITRARYCLOSEDPROFILEDEF"||e.t==="IFCARBITRARYPROFILEDEFWITHVOIDS") return closed(curve(ref(e.a[2]),0));
    if(e.t==="IFCRECTANGLEPROFILEDEF"){ const M=e.a[2]?a2p(ref(e.a[2])):ID, x=(+e.a[3]||0)/2, y=(+e.a[4]||0)/2; return [[-x,-y],[x,-y],[x,y],[-x,y]].map(p=>ap(M,[p[0],p[1],0])); }
    return []; }
  // the points of a body in its product's frame
  function solidPts(e,depth){ if(!e||depth>6) return [];
    if(e.t==="IFCEXTRUDEDAREASOLID"){ const M=e.a[1]?a2p(ref(e.a[1])):ID, d=apv(M,dir(ref(e.a[2]))||[0,0,1]), D=+e.a[3]||0, base=profile(ref(e.a[0])).map(p=>ap(M,[p[0],p[1],0]));
      return base.concat(base.map(p=>[p[0]+d[0]*D,p[1]+d[1]*D,p[2]+d[2]*D])); }
    if(e.t==="IFCFACETEDBREP"){ const sh=ref(e.a[0]), out=[]; refs(sh&&sh.a[0]).forEach(f=>refs(f.a[0]).forEach(b=>{ const lp=ref(b.a[0]); if(lp&&lp.t==="IFCPOLYLOOP") refs(lp.a[0]).forEach(p=>out.push(pt(p))); })); return out; }
    if(e.t==="IFCBOOLEANCLIPPINGRESULT"||e.t==="IFCBOOLEANRESULT") return solidPts(ref(e.a[1]),depth+1);
    return []; }
  const bodyPts=prod=>[].concat(...reps(prod,"body").map(i=>solidPts(i,0)));

  // where things are: element → its level (contained in it, or part of something that is)
  const up=new Map();
  all("IFCRELCONTAINEDINSPATIALSTRUCTURE").forEach(r=>{ const s=ref(r.a[5]); if(s) refs(r.a[4]).forEach(o=>up.set(o.id,s.id)); });
  all("IFCRELAGGREGATES").forEach(r=>{ const w=ref(r.a[4]); if(w) refs(r.a[5]).forEach(o=>{ if(!up.has(o.id)) up.set(o.id,w.id); }); });
  const storeys=all("IFCBUILDINGSTOREY"), sIds=new Set(storeys.map(s=>s.id));
  const levelOf=id=>{ let k=id, g=0; while(k!=null&&g++<20){ if(sIds.has(k)&&k!==id) return k; k=up.get(k); } return null; };
  const L=new Map(storeys.map(s=>[s.id,{id:"l"+s.id,name:String(s.a[2]||s.a[7]||"Level"),z:placement(ref(s.a[5])).o[2],walls:[],spaces:[],openings:[],zones:[],skipped:[],approx:[]}]));
  prog(0.62);

  // walls: centre line = the Axis moved by the material layers' offset; thickness = the layers (else the body's width)
  const usage=new Map(); all("IFCRELASSOCIATESMATERIAL").forEach(r=>{ const m=ref(r.a[5]); if(m&&m.t==="IFCMATERIALLAYERSETUSAGE") refs(r.a[4]).forEach(o=>usage.set(o.id,m)); });
  const wallInfo=new Map(), wallTypes=["IFCWALLSTANDARDCASE","IFCWALL","IFCWALLELEMENTEDCASE"];
  const unplaced=[], noLevel=(kind,e)=>unplaced.push({kind,name:String(e.a[2]||"")});   // on no level: listed in the preview, never dropped silently
  wallTypes.forEach(ty=>all(ty).forEach(e=>{ const lv=L.get(levelOf(e.id)); if(!lv){ noLevel("wall",e); return; } const name=String(e.a[2]||"");
    const M=placement(ref(e.a[5])), ax=reps(e,"axis")[0], pts=ax?curve(ax,0):[], body=bodyPts(e);
    if(pts.length<2){ lv.skipped.push({kind:"wall",name,reason:"unknown shape"}); return; }
    let t=0, c=0; const u=usage.get(e.id);
    if(u){ const ls=ref(u.a[0]); t=refs(ls&&ls.a[0]).reduce((s,l)=>s+(+l.a[1]||0),0); c=(+u.a[3]||0)+(u.a[2]&&u.a[2].e==="NEGATIVE"?-1:1)*t/2; }
    if(!(t>0)&&body.length){ const a=pts[0], b=pts[pts.length-1], d=norm3([b[0]-a[0],b[1]-a[1],0]); let lo=Infinity, hi=-Infinity;
      body.forEach(p=>{ const v=(p[1]-a[1])*d[0]-(p[0]-a[0])*d[1]; lo=Math.min(lo,v); hi=Math.max(hi,v); }); t=hi-lo; c=(hi+lo)/2; }
    if(!(t>0)){ lv.skipped.push({kind:"wall",name,reason:"unknown shape"}); return; }
    let zlo=Infinity, zhi=-Infinity; body.forEach(p=>{ zlo=Math.min(zlo,p[2]); zhi=Math.max(zhi,p[2]); });
    const segs=[]; for(let i=0;i+1<pts.length;i++){ const a=pts[i], b=pts[i+1], dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy); if(len<1e-9) continue; const n=[-dy/len,dx/len];
      segs.push({id:"w"+e.id+(pts.length>2?"_"+i:""),a:ap(M,[a[0]+n[0]*c,a[1]+n[1]*c,0]),b:ap(M,[b[0]+n[0]*c,b[1]+n[1]*c,0])}); }
    if(!segs.length){ lv.skipped.push({kind:"wall",name,reason:"unknown shape"}); return; }
    const h=body.length?zhi-zlo:0, z0=ap(M,[0,0,body.length?zlo:0])[2], base=(z0-lv.z)*scale;
    // walls that do not stand on this floor are not part of its plan (as in Revit's plan): foundations below it, headers and bulkheads above doors
    if(body.length&&base+h*scale<=0.05){ lv.skipped.push({kind:"wall",name,reason:"below the floor (foundation)"}); return; }
    if(base>=1.5){ lv.skipped.push({kind:"wall",name,reason:"starts above the floor (header or bulkhead)"}); return; }
    segs.forEach(sg=>lv.walls.push({id:sg.id,a:sg.a,b:sg.b,t,h,name}));
    if(segs.length>1) lv.approx.push({kind:"curved wall",name,pieces:segs.length});
    wallInfo.set(e.id,{segs,t,z0,lv}); }));
  all("IFCCURTAINWALL").forEach(e=>{ const lv=L.get(levelOf(e.id)); if(lv) lv.skipped.push({kind:"curtain wall",name:String(e.a[2]||"")}); else noLevel("curtain wall",e); });
  prog(0.8);

  // rooms: the body's bottom (a raised outline, or the lowest face of a faceted body), placed by the room's own placement
  // (Revit's FootPrint is written in the level's frame, so it is not used)
  const spaceOf=new Map();
  all("IFCSPACE").forEach(e=>{ const lv=L.get(levelOf(e.id)); if(!lv){ unplaced.push({kind:"room",name:String(e.a[7]||e.a[2]||"")}); return; } const M=placement(ref(e.a[5])); let o=null, h=0;
    for(const it of reps(e,"body")){ let s=it; while(s&&(s.t==="IFCBOOLEANCLIPPINGRESULT"||s.t==="IFCBOOLEANRESULT")) s=ref(s.a[1]); if(!s) continue;
      if(s.t==="IFCEXTRUDEDAREASOLID"){ const P=s.a[1]?a2p(ref(s.a[1])):ID, pr=profile(ref(s.a[0])); if(pr.length>=3){ o=pr.map(p=>ap(P,[p[0],p[1],0])); h=(+s.a[3]||0)*Math.abs(apv(P,dir(ref(s.a[2]))||[0,0,1])[2]); break; } }
      if(s.t==="IFCFACETEDBREP"){ const sh=ref(s.a[0]), loops=[]; let zmin=Infinity, zmax=-Infinity;
        refs(sh&&sh.a[0]).forEach(f=>refs(f.a[0]).forEach(b=>{ if(b.t!=="IFCFACEOUTERBOUND") return; const lp=ref(b.a[0]); if(!lp||lp.t!=="IFCPOLYLOOP") return; const ps=refs(lp.a[0]).map(pt); ps.forEach(p=>{ zmin=Math.min(zmin,p[2]); zmax=Math.max(zmax,p[2]); }); loops.push(ps); }));
        const tol=Math.max(1e-9,(zmax-zmin)*1e-4); let best=null; loops.forEach(ps=>{ if(ps.length<3||!ps.every(p=>Math.abs(p[2]-zmin)<=tol)) return; const a=Math.abs(area2(ps)); if(!best||a>best.a) best={a,ps}; });
        if(best){ o=best.ps; h=zmax-zmin; break; } } }
    const number=String(e.a[2]||""), name=String(e.a[7]||e.a[2]||"");
    if(!o){ lv.skipped.push({kind:"room",name:(number?number+" ":"")+name,reason:"unknown shape"}); return; }
    const w=o.map(p=>ap(M,p)); if(area2(w)<0) w.reverse();
    const sp={id:"s"+e.id,name,number:e.a[7]?number:"",outline:w,h,area:0}; lv.spaces.push(sp); spaceOf.set(e.id,{sp,lv}); });
  // zones (Revit's zones: apartments)
  all("IFCRELASSIGNSTOGROUP").forEach(r=>{ const g=ref(r.a[6]); if(!g||g.t!=="IFCZONE") return; const by=new Map();
    refs(r.a[4]).forEach(o=>{ const s=spaceOf.get(o.id); if(!s) return; if(!by.has(s.lv)) by.set(s.lv,[]); by.get(s.lv).push(s.sp.id); });
    by.forEach((ids,lv)=>lv.zones.push({name:String(g.a[2]||""),spaces:ids})); });
  prog(0.9);

  // doors and windows: the opening they fill (cut into the wall) gives the place along the wall and the sill
  const hostOf=new Map(), openingOf=new Map();
  all("IFCRELVOIDSELEMENT").forEach(r=>{ const w=ref(r.a[4]), o=ref(r.a[5]); if(w&&o) hostOf.set(o.id,w.id); });
  all("IFCRELFILLSELEMENT").forEach(r=>{ const o=ref(r.a[4]), d=ref(r.a[5]); if(o&&d) openingOf.set(d.id,o.id); });
  const curtain=new Set((byType.get("IFCCURTAINWALL")||[]));
  [["IFCDOOR","door"],["IFCWINDOW","window"]].forEach(([ty,kind])=>all(ty).forEach(e=>{ const name=String(e.a[2]||""), op=E(openingOf.get(e.id)), host=op?hostOf.get(op.id):null;
    let lv=L.get(levelOf(e.id)); const wi=host!=null?wallInfo.get(host):null; if(wi) lv=wi.lv; if(!lv){ noLevel(kind,e); return; }
    if(host!=null&&curtain.has(host)){ lv.skipped.push({kind,name,reason:"in a curtain wall"}); return; }
    const src=op||e, M=placement(ref(src.a[5])); let ps=bodyPts(src).map(p=>ap(M,p)); if(!ps.length) ps=[M.o];
    const c=ps.reduce((s,p)=>[s[0]+p[0]/ps.length,s[1]+p[1]/ps.length],[0,0]);
    // the wall: its host, else the nearest wall of the level that it lies in
    let best=null; const tryWall=(id,inf)=>inf.segs.forEach((sg,k)=>{ const d=[sg.b[0]-sg.a[0],sg.b[1]-sg.a[1]], len=Math.hypot(d[0],d[1]), u=[d[0]/len,d[1]/len];
      const s=(c[0]-sg.a[0])*u[0]+(c[1]-sg.a[1])*u[1], off=Math.abs((c[1]-sg.a[1])*u[0]-(c[0]-sg.a[0])*u[1]); if(s<-inf.t||s>len+inf.t) return;
      if(!best||off<best.off) best={sg,inf,u,len,off}; });
    if(wi) tryWall(host,wi); else wallInfo.forEach((inf,id)=>{ if(inf.lv===lv) tryWall(id,inf); });
    if(!best||(!wi&&best.off>best.inf.t/2+0.3/scale)){ lv.skipped.push({kind,name,reason:"not in a wall"}); return; }
    let s0=Infinity, s1=-Infinity, z0=Infinity, z1=-Infinity; ps.forEach(p=>{ const s=(p[0]-best.sg.a[0])*best.u[0]+(p[1]-best.sg.a[1])*best.u[1]; s0=Math.min(s0,s); s1=Math.max(s1,s); z0=Math.min(z0,p[2]); z1=Math.max(z1,p[2]); });
    const W=+e.a[9]>0?+e.a[9]:(s1>s0?s1-s0:0), H=+e.a[8]>0?+e.a[8]:(z1>z0?z1-z0:0);
    lv.openings.push({id:"o"+e.id,kind,name,wall:best.sg.id,s:Math.max(0,Math.min(best.len,(s0+s1)/2)),w:W,h:H,sill:kind==="door"?0:Math.max(0,z0-best.inf.z0)}); }));

  // metres; the model moved to start at 0,0 (one shift for all levels, so they stay above each other)
  const out=[...L.values()].sort((a,b)=>a.z-b.z); let x0=Infinity, y0=Infinity;
  out.forEach(lv=>{ lv.walls.forEach(w=>{ x0=Math.min(x0,w.a[0],w.b[0]); y0=Math.min(y0,w.a[1],w.b[1]); }); lv.spaces.forEach(s=>s.outline.forEach(p=>{ x0=Math.min(x0,p[0]); y0=Math.min(y0,p[1]); })); });
  if(!isFinite(x0)){ x0=0; y0=0; }
  const P=p=>[R6((p[0]-x0)*scale),R6((p[1]-y0)*scale)];
  out.forEach(lv=>{ lv.elev=R6(lv.z*scale); delete lv.z;
    lv.walls=lv.walls.map(w=>({id:w.id,a:P(w.a),b:P(w.b),t:R6(w.t*scale),h:R6(w.h*scale),name:w.name})).filter(w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])>1e-4);
    lv.spaces.forEach(s=>{ s.outline=closed(s.outline.map(P)); s.h=R6(s.h*scale); s.area=R6(Math.abs(area2(s.outline))); });
    lv.openings.forEach(o=>{ o.s=R6(o.s*scale); o.w=R6(o.w*scale); o.h=R6(o.h*scale); o.sill=R6(o.sill*scale); }); });
  prog(1);
  const unitName={0.001:"mm",0.01:"cm",1:"m",0.3048:"ft",0.0254:"in"}[Math.round(scale*1e6)/1e6]||String(scale);
  return {schema,unit:scale,unitName,storeys:out,unplaced};
}

const api={ifcParse};
if(typeof module!=="undefined"&&module.exports) module.exports=api; else Object.assign(root,api);
}
// the app starts the reader in a Worker from this function's own text (so a big file does not freeze the page)
ifcCoreFactory(typeof window!=="undefined"?window:(typeof self!=="undefined"?self:this));
