/* ============================================================
   v24 — advanced calculator, floating over the page
   · units inside calculations:  5 m to in · 10 ft + 6 in to cm · 4 m × 3.5 m · 5' 6"
   · full history (saved, searchable, named, reusable) · memory M+ M− MR MC
   · construction formulas · "→ Field" puts the result in the box you were filling
   ============================================================ */
const CALC={deg:true,inv:false,ans:{v:0,d:[0,0]},ansP:{},mem:null,memP:{},hist:[],x:null,y:null,tab:"calc",q:"",fx:"rect"};
try{ const s=JSON.parse(localStorage.getItem("babyCalc2")||localStorage.getItem("babyCalc")||"null");
  if(s){ CALC.deg=s.deg!==false; CALC.hist=(Array.isArray(s.hist)?s.hist:[]).slice(0,200).map(x=>({e:String(x.e||""),r:String(x.r||""),t:x.t||0,label:String(x.label||"")})); if(s.ans&&s.ans.d) CALC.ans=s.ans; if(s.mem&&s.mem.d){ CALC.mem=s.mem; CALC.memP=s.memP||{}; } CALC.ansP=s.ansP||{}; } }catch(e){}
function calcSave(){ try{ localStorage.setItem("babyCalc2",JSON.stringify({deg:CALC.deg,hist:CALC.hist,ans:CALC.ans,ansP:CALC.ansP,mem:CALC.mem,memP:CALC.memP})); }catch(e){} }

// units: factor to metre / kilogram, dimension [length power, mass power]
const CU={};
[["mm",.001,1,"L"],["cm",.01,1,"L"],["m",1,1,"L"],["km",1000,1,"L"],["in",.0254,1,"L"],["ft",.3048,1,"L"],["yd",.9144,1,"L"],
 ["ha",1e4,2,"A"],["dunam",2500,2,"A"],["olk",625,2,"A"],["l",.001,3,"V","L"],["ml",1e-6,3,"V","mL"],["gal",.003785411784,3,"V"],
 ["g",.001,0,"M"],["kg",1,0,"M"],["ton",1000,0,"M"],["lb",.45359237,0,"M"]].forEach(u=>{ CU[u[0]]={f:u[1],d:u[3]==="M"?[0,1]:[u[2],0],k:u[3],s:u[4]||u[0]}; });
Object.assign(CU,{inch:CU.in,inches:CU.in,feet:CU.ft,foot:CU.ft,hectare:CU.ha,donum:CU.dunam,dunum:CU.dunam,litre:CU.l,liter:CU.l,litres:CU.l,liters:CU.l,tonne:CU.ton,tons:CU.ton,kgs:CU.kg});
const Qv=(v,d)=>({v,d:d||[0,0]}); const dimless=q=>!q.d[0]&&!q.d[1]; const sameD=(a,b)=>a.d[0]===b.d[0]&&a.d[1]===b.d[1];
function calcPre(src){
  let s=String(src).replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-").replace(/,/g,"").replace(/√/g,"sqrt").replace(/π/g,"pi").replace(/²/g,"^2").replace(/³/g,"^3").replace(/[′’]/g,"'").replace(/[″”]/g,"\"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d));
  s=s.replace(/(\d*\.?\d+)\s*(ft|feet|')\s*(\d*\.?\d+)\s*(in|inch|inches|")/gi,"($1 ft + $3 in)").replace(/(\d*\.?\d+)\s*m\s+(\d*\.?\d+)\s*(cm|mm)\b/gi,"($1 m + $2 $3)");
  return s;
}
// safe evaluator (no eval) with units
function calcRun(src){
  const s=calcPre(src); const toks=[]; let i=0;
  while(i<s.length){ const c=s[i];
    if(/\s/.test(c)){ i++; continue; }
    if(/[0-9.]/.test(c)){ let j=i; while(j<s.length&&/[0-9.]/.test(s[j])) j++; if(s[j]==="e"&&/[0-9+-]/.test(s[j+1]||"")&&!/[a-z]/i.test(s[j+2]||"")){ j++; if(/[+-]/.test(s[j])) j++; while(j<s.length&&/[0-9]/.test(s[j])) j++; } const v=parseFloat(s.slice(i,j)); if(!isFinite(v)) throw new Error("syntax"); toks.push({t:"n",v}); i=j; continue; }
    if(c==="'"||c==="\""){ toks.push({t:"w",v:c==="'"?"ft":"in"}); i++; continue; }
    if(/[a-z]/i.test(c)){ let j=i; while(j<s.length&&/[a-z⁻¹]/i.test(s[j])) j++; toks.push({t:"w",v:s.slice(i,j).toLowerCase()}); i=j; continue; }
    if("+-*/^%!()".indexOf(c)>=0){ toks.push({t:"o",v:c}); i++; continue; }
    throw new Error("syntax");
  }
  if(!toks.length) throw new Error("empty");
  let open=0; toks.forEach(t=>{ if(t.v==="(") open++; if(t.v===")") open--; }); for(;open>0;open--) toks.push({t:"o",v:")"});
  const prefs={}; let p=0; const peek=()=>toks[p], take=()=>toks[p++]; const D=CALC.deg?Math.PI/180:1;
  const need=q=>{ if(!dimless(q)) throw new Error("units"); return q.v; };
  const F={sin:x=>Math.sin(x*D),cos:x=>Math.cos(x*D),tan:x=>{ if(CALC.deg&&Math.abs(((x%180)+180)%180-90)<1e-9) throw new Error("undef"); return Math.tan(x*D); },asin:x=>Math.asin(x)/D,acos:x=>Math.acos(x)/D,atan:x=>Math.atan(x)/D,log:Math.log10,ln:Math.log,exp:Math.exp};
  const add=(a,b,sg)=>{ if(!sameD(a,b)) throw new Error("units"); return Qv(a.v+sg*b.v,a.d); };
  const mul=(a,b)=>Qv(a.v*b.v,[a.d[0]+b.d[0],a.d[1]+b.d[1]]);
  const div=(a,b)=>{ if(b.v===0) throw new Error("div0"); return Qv(a.v/b.v,[a.d[0]-b.d[0],a.d[1]-b.d[1]]); };
  const pw=(a,b)=>{ const e=need(b); const d=[a.d[0]*e,a.d[1]*e]; if(!dimless(a)&&(Math.abs(d[0]-Math.round(d[0]))>1e-9||Math.abs(d[1]-Math.round(d[1]))>1e-9)) throw new Error("units"); return Qv(Math.pow(a.v,e),[Math.round(d[0]),Math.round(d[1])]); };
  const starts=t=>t&&(t.t==="n"||t.t==="w"||(t.t==="o"&&t.v==="("));
  function expr(){ let v=term(); while(peek()&&peek().t==="o"&&(peek().v==="+"||peek().v==="-")){ const o=take().v; const r=term(); const sg=o==="+"?1:-1; v=(r.pct&&dimless(r)&&!dimless(v))||(r.pct&&dimless(r)&&dimless(v)&&!v.pct)?Qv(v.v*(1+sg*r.v),v.d):add(v,r,sg); } return v; }
  function term(){ let v=unary(); for(;;){ const t=peek(); if(t&&t.t==="o"&&(t.v==="*"||t.v==="/")){ take(); const r=unary(); v=t.v==="*"?mul(v,r):div(v,r); } else if(starts(t)) v=mul(v,unary()); else break; } return v; }
  function unary(){ const t=peek(); if(t&&t.t==="o"&&(t.v==="-"||t.v==="+")){ take(); const v=unary(); return t.v==="-"?Qv(-v.v,v.d):v; } return power(); }
  function power(){ const b=postfix(); const t=peek(); if(t&&t.t==="o"&&t.v==="^"){ take(); return pw(b,unary()); } return b; }
  function postfix(){ let v=primary(); for(;;){ const t=peek(); if(t&&t.t==="o"&&t.v==="%"){ take(); v=Qv(v.v/100,v.d); v.pct=true; } else if(t&&t.t==="o"&&t.v==="!"){ take(); const n=need(v); if(n<0||n>170||Math.abs(n-Math.round(n))>1e-9) throw new Error("fact"); let f=1; for(let k=2;k<=Math.round(n);k++) f*=k; v=Qv(f); } else break; } return v; }
  function arg(){ const n=peek(); if(n&&n.t==="o"&&n.v==="("){ take(); const a=expr(); const c=take(); if(!c||c.v!==")") throw new Error("syntax"); return a; } return power(); }
  function primary(){ const t=take(); if(!t) throw new Error("syntax");
    if(t.t==="n"){ let q=Qv(t.v); const n=peek(); if(n&&n.t==="w"&&CU[n.v]){ take(); const u=CU[n.v]; if(!prefs[u.k]) prefs[u.k]=u.s; let uq=Qv(u.f,u.d.slice()); const c=peek(); if(c&&c.t==="o"&&c.v==="^"){ take(); uq=pw(uq,unary()); } q=mul(q,uq); } return q; }
    if(t.t==="o"&&t.v==="("){ const v=expr(); const c=take(); if(!c||c.v!==")") throw new Error("syntax"); return v; }
    if(t.t==="w"){ const inv=/⁻¹/.test(t.v); const w=t.v.replace(/⁻¹/g,"");
      if(w==="pi") return Qv(Math.PI); if(w==="e") return Qv(Math.E);
      if(w==="ans"){ Object.keys(CALC.ansP||{}).forEach(k=>{ if(!prefs[k]) prefs[k]=CALC.ansP[k]; }); return Qv(CALC.ans.v,CALC.ans.d.slice()); }
      if(w==="mr"||w==="mem"){ if(!CALC.mem) throw new Error("mem"); return Qv(CALC.mem.v,CALC.mem.d.slice()); }
      if(CU[w]){ const u=CU[w]; if(!prefs[u.k]) prefs[u.k]=u.s; return Qv(u.f,u.d.slice()); }
      if(w==="sqrt"||w==="cbrt"){ const a=arg(); const r=w==="sqrt"?2:3; if(a.d[0]%r||a.d[1]%r) throw new Error("units"); if(w==="sqrt"&&a.v<0) throw new Error("undef"); return Qv(w==="sqrt"?Math.sqrt(a.v):Math.cbrt(a.v),[a.d[0]/r,a.d[1]/r]); }
      if(w==="abs"){ const a=arg(); return Qv(Math.abs(a.v),a.d); }
      const fn=F[inv?"a"+w:w]; if(!fn) throw new Error("name"); const r=fn(need(arg())); if(!isFinite(r)) throw new Error("undef"); return Qv(r); }
    throw new Error("syntax"); }
  const v=expr(); if(p<toks.length) throw new Error("syntax"); if(!isFinite(v.v)) throw new Error("undef");
  return {q:v,prefs};
}
function calcFmt(v){ if(Math.abs(v)<1e-12) return "0"; const a=Math.abs(v); if(a>=1e15||a<1e-9) return v.toExponential(8).replace(/\.?0+e/,"e"); return String(+v.toPrecision(12)); }
const supP=s=>String(s).replace(/\^2/g,"²").replace(/\^3/g,"³");
function ftIn(m){ const tot=Math.abs(m)/0.0254; let ft=Math.floor(tot/12), inch=Math.round((tot-ft*12)*100)/100; if(inch>=12){ ft++; inch=0; } return (m<0?"−":"")+ft+"' "+inch+"\""; }
function siLab(d){ return [d[0]?"m"+(d[0]===1?"":supP("^"+d[0])):"",d[1]?"kg"+(d[1]===1?"":"^"+d[1]):""].filter(Boolean).join("·"); }
function siOf(q){ const d=q.d; const v=+q.v.toPrecision(10); if(d[0]===3&&!d[1]) return calcFmt(v)+" m³ = "+calcFmt(+(q.v*1000).toPrecision(10))+" L"; if(dimless(q)) return ""; return calcFmt(v)+" "+siLab(d); }
// result in the unit the user typed, plus the metric value
function calcShow(res,target){
  const q=res.q, pf=res.prefs||{};
  if(target){ const tg=target.trim().toLowerCase().replace(/\s+/g,"");
    if(/^(ftin|ft-in|ft\+in|feetinches|ft&in)$/.test(tg)){ if(q.d[0]!==1||q.d[1]) throw new Error("units"); return {main:ftIn(q.v),num:q.v/0.3048,unit:"ft",si:calcFmt(q.v)+" m"}; }
    const t=calcRun(target).q; if(!sameD(q,t)) throw new Error("units"); const w=target.trim().toLowerCase(); const lab=CU[w]?CU[w].s:supP(target.trim());
    const n=+(q.v/t.v).toPrecision(10); return {main:calcFmt(n)+" "+lab,num:n,unit:lab,si:siOf(q)}; }
  if(dimless(q)) return {main:calcFmt(q.v),num:q.v,unit:"",si:""};
  const d=q.d; let lab=null,f=1;
  if(d[0]===1&&!d[1]){ lab=pf.L||"m"; f=CU[lab.toLowerCase()].f; }
  else if(d[0]===2&&!d[1]){ if(pf.A){ lab=pf.A; f=CU[pf.A.toLowerCase()].f; } else { const l=pf.L||"m"; lab=l+"²"; f=Math.pow(CU[l].f,2); } }
  else if(d[0]===3&&!d[1]){ if(pf.V){ lab=pf.V; f=CU[pf.V.toLowerCase()].f; } else { const l=pf.L||"m"; lab=l+"³"; f=Math.pow(CU[l].f,3); } }
  else if(!d[0]&&d[1]===1){ lab=pf.M||"kg"; f=CU[lab.toLowerCase()].f; }
  if(!lab) return {main:calcFmt(q.v)+" "+siLab(d),num:q.v,unit:siLab(d),si:""};
  const n=+(q.v/f).toPrecision(10); const si=siOf(q); return {main:calcFmt(n)+" "+lab,num:n,unit:lab,si:si.indexOf(calcFmt(n)+" "+lab)===0?"":si};
}
function calcEval(src){ const m=String(src).match(/^(.*\S)\s+(?:to|→|->)\s+(.+)$/i); const r=calcRun(m?m[1]:src); return calcShow(r,m?m[2]:null); }
function calcErr(e){ return T({div0:"Cannot divide by zero",units:"The units don't match",mem:"Memory is empty",undef:"Not defined",fact:"Factorial needs a whole number"}[e.message]||"Check the calculation"); }

/* ---- construction formulas ---- */
const CF=[
  {id:"rect",n:"Rectangle area",i:[["l","Length (m)",5],["w","Width (m)",4]],f:x=>[["Area",x.l*x.w,"m²"],["Perimeter",2*(x.l+x.w),"m"]]},
  {id:"circle",n:"Circle",i:[["d","Diameter (m)",2]],f:x=>[["Area",Math.PI*x.d*x.d/4,"m²"],["Circumference",Math.PI*x.d,"m"]]},
  {id:"tank",n:"Round tank volume",i:[["d","Diameter (m)",1.2],["h","Height (m)",1.5]],f:x=>{ const v=Math.PI*x.d*x.d/4*x.h; return [["Volume",v,"m³"],["Litres",v*1000,"L"]]; }},
  {id:"box",n:"Box / tank volume",i:[["l","Length (m)",2],["w","Width (m)",1.5],["h","Height (m)",1]],f:x=>{ const v=x.l*x.w*x.h; return [["Volume",v,"m³"],["Litres",v*1000,"L"]]; }},
  {id:"pipe",n:"Water inside a pipe",i:[["d","Inside diameter (mm)",20],["l","Length (m)",10]],f:x=>{ const v=Math.PI*Math.pow(x.d/1000,2)/4*x.l; return [["Litres",v*1000,"L"]]; }},
  {id:"diag",n:"Diagonal (3-4-5 check)",i:[["a","Side a (m)",3],["b","Side b (m)",4]],f:x=>[["Diagonal",Math.hypot(x.a,x.b),"m"]]},
  {id:"slope",n:"Slope / fall",i:[["r","Fall (cm)",2],["l","Over length (m)",1]],f:x=>{ const pc=x.l>0?x.r/100/x.l*100:0; return [["Slope",pc,"%"],["Angle",Math.atan(pc/100)*180/Math.PI,"°"],["1 in",pc>0?100/pc:0,""]]; }},
  {id:"conc",n:"Concrete and cement",i:[["l","Length (m)",5],["w","Width (m)",4],["t","Thickness (cm)",15]],f:x=>{ const v=x.l*x.w*x.t/100; const kg=C("c_C25/30")||350; return [["Concrete",v,"m³"],["Cement bags (C25/30)",Math.ceil(v*kg/C("bag_kg")),""],["Sand",v*C("conc_sand"),"m³"],["Gravel",v*C("conc_gravel"),"m³"]]; }},
  {id:"stairs",n:"Stairs",i:[["h","Floor-to-floor height (cm)",320],["r","Target riser (cm)",16]],f:x=>{ const n=Math.max(1,Math.ceil(x.h/Math.max(1,x.r))); const rr=x.h/n; return [["Risers",n,""],["Riser height",rr,"cm"],["Tread (2R + T = 63 cm)",63-2*rr,"cm"],["Going length",(n-1)*(63-2*rr)/100,"m"]]; }},
  {id:"pct",n:"Percentage",i:[["a","Amount",1000],["p","Percent (%)",15]],f:x=>[["Percent of amount",x.a*x.p/100,""],["Amount + %",x.a*(1+x.p/100),""],["Amount − %",x.a*(1-x.p/100),""]]}
];
const CF_UNIT={"m²":"m²","m³":"m³","m":"m","L":"L","cm":"cm"};

/* ---- the panel ---- */
let calcField=null;
document.addEventListener("focusin",e=>{ const t=e.target; if(t&&t.matches&&t.matches("input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color]):not([readonly]),textarea")&&!t.closest("#calcPanel")) calcField=t; });
function toField(n){ const f=calcField; if(!f||!f.isConnected){ toast(T("Click the box you want to fill first, then press → Field.")); return; }
  const v=String(+(+n).toFixed(6)); f.value=v; f.dispatchEvent(new Event("input",{bubbles:true})); f.dispatchEvent(new Event("change",{bubbles:true}));
  f.classList.remove("calc-filled"); void f.offsetWidth; f.classList.add("calc-filled"); toast(T("Put into the field")+": "+v); }
const CALC_KEYS=[
  [["2nd","fn"],["sin","f"],["cos","f"],["tan","f"],["DEG","mode"]],
  [["√","f"],["x²","sq"],["xʸ","pow"],["log","f"],["ln","f"]],
  [["(","t"],[")","t"],["%","t"],["π","t"],["n!","fact"]],
  [["7","d"],["8","d"],["9","d"],["÷","op"],["AC","ac"]],
  [["4","d"],["5","d"],["6","d"],["×","op"],["⌫","bs"]],
  [["1","d"],["2","d"],["3","d"],["−","op"],["Ans","t"]],
  [["0","d"],[".","d"],["e","t"],["+","op"],["=","eq"]]
];
const CALC_UNITS=["m","cm","mm","in","ft","m²","m³","L","kg","dunam","to"];
function openCalc(){
  let p=document.getElementById("calcPanel"); if(p){ p.classList.remove("min"); const i=p.querySelector("#calcIn"); if(i) i.focus(); return; }
  p=document.createElement("div"); p.id="calcPanel"; p.className="calc"; p.setAttribute("role","dialog"); p.setAttribute("aria-label",T("Calculator"));
  p.innerHTML="<div class='calc-h' id='calcDrag'><b>"+h(T("Calculator"))+"</b><span class='calc-m notr' id='calcMem' hidden>M</span><span class='grow'></span><button type='button' class='icon-btn' data-k='min' aria-label='"+h(T("Minimise"))+"' title='"+h(T("Minimise"))+"'>–</button><button type='button' class='icon-btn' data-k='close' aria-label='"+h(T("Close"))+"' title='"+h(T("Close"))+"'>×</button></div>"+
    "<div class='calc-tabs' role='tablist'><button type='button' role='tab' data-tab='calc'>"+h(T("Calculator"))+"</button><button type='button' role='tab' data-tab='hist'>"+h(T("History"))+" <span class='num' id='calcHn'></span></button><button type='button' role='tab' data-tab='fx'>"+h(T("Formulas"))+"</button></div>"+
    "<div class='calc-b'><div class='calc-pane' data-pane='calc'><div class='calc-hist notr' id='calcRecent'></div><div class='calc-disp'><input id='calcIn' class='notr' dir='ltr' autocomplete='off' spellcheck='false' aria-label='"+h(T("Calculation"))+"' placeholder='5 m to in'><div class='calc-res notr' id='calcRes' aria-live='polite'></div></div>"+
      "<div class='calc-units notr'>"+CALC_UNITS.map(u=>"<button type='button' data-u='"+h(u)+"'>"+h(u)+"</button>").join("")+"</div>"+
      "<div class='calc-memrow notr'><button type='button' data-mm='mc'>MC</button><button type='button' data-mm='mr'>MR</button><button type='button' data-mm='m+'>M+</button><button type='button' data-mm='m-'>M−</button><button type='button' class='to-field' data-mm='field' title='"+h(T("Put the result into the box you were typing in"))+"'>→ "+h(T("Field"))+"</button></div>"+
      "<div class='calc-keys notr'>"+CALC_KEYS.map(r=>r.map(k=>"<button type='button' class='ck "+k[1]+"' data-ck='"+h(k[0])+"' data-kind='"+k[1]+"'>"+h(k[0])+"</button>").join("")).join("")+"</div>"+
      "<div class='calc-f'><button type='button' class='btn small ghost' data-k='copy'>"+h(T("Copy result"))+"</button><button type='button' class='linkbtn small' data-k='help'>"+h(T("Units help"))+"</button></div><div class='calc-help' id='calcHelp' hidden></div></div>"+
    "<div class='calc-pane' data-pane='hist' hidden><div class='calc-hs'><input id='calcHq' type='search' placeholder='"+h(T("Search history"))+"' aria-label='"+h(T("Search history"))+"'><button type='button' class='btn small ghost' data-k='copyall'>"+h(T("Copy all"))+"</button><button type='button' class='btn small danger-ghost' data-k='clear'>"+h(T("Clear"))+"</button></div><div class='calc-hl notr' id='calcHl'></div></div>"+
    "<div class='calc-pane' data-pane='fx' hidden><div class='calc-fxs' id='calcFxs'></div><div id='calcFx'></div></div></div>";
  document.body.appendChild(p);
  const $=q=>p.querySelector(q); const inp=$("#calcIn");
  if(CALC.x!=null&&innerWidth>=560){ p.style.left=Math.min(innerWidth-80,CALC.x)+"px"; p.style.top=Math.max(4,Math.min(innerHeight-80,CALC.y))+"px"; p.style.right="auto"; p.style.bottom="auto"; }
  let clearArm=0;
  const memBadge=()=>{ $("#calcMem").hidden=!CALC.mem; if(CALC.mem) $("#calcMem").title=T("Memory")+": "+calcShow({q:CALC.mem,prefs:CALC.memP}).main; };
  const recent=()=>{ $("#calcRecent").innerHTML=CALC.hist.slice(0,3).reverse().map((x,i)=>"<button type='button' data-rh='"+(Math.min(2,CALC.hist.length-1)-i)+"'><span>"+h(x.label?x.label+": ":"")+h(x.e)+" =</span><b>"+h(x.r)+"</b></button>").join(""); $("#calcHn").textContent=CALC.hist.length?"("+CALC.hist.length+")":""; };
  const keys=()=>{ p.querySelector("[data-ck='DEG']").textContent=CALC.deg?"DEG":"RAD"; ["sin","cos","tan"].forEach(f=>{ p.querySelector("[data-ck='"+f+"']").textContent=CALC.inv?f+"⁻¹":f; }); p.querySelector("[data-ck='2nd']").classList.toggle("on",CALC.inv); };
  const preview=()=>{ const v=inp.value.trim(); const r=$("#calcRes"); r.classList.remove("err"); if(!v){ r.innerHTML=""; return; } try{ const o=calcEval(v); r.innerHTML="= "+h(o.main)+(o.si?"<span class='calc-si'>"+h(o.si)+"</span>":""); }catch(e){ r.innerHTML=e.message==="units"?"<span class='calc-warn'>"+h(calcErr(e))+"</span>":""; } };
  function insert(t){ const a=inp.selectionStart??inp.value.length, b=inp.selectionEnd??inp.value.length; inp.value=inp.value.slice(0,a)+t+inp.value.slice(b); const c=a+t.length; inp.focus(); inp.setSelectionRange(c,c); preview(); }
  function current(){ const v=inp.value.trim(); if(v){ const m=v.match(/^(.*\S)\s+(?:to|→|->)\s+(.+)$/i); return calcRun(m?m[1]:v); } return {q:CALC.ans,prefs:CALC.ansP}; }
  function fail(e){ const r=$("#calcRes"); r.textContent=calcErr(e); r.classList.add("err"); p.classList.remove("shake"); void p.offsetWidth; p.classList.add("shake"); }
  function equals(){ const v=inp.value.trim(); if(!v) return; try{ const m=v.match(/^(.*\S)\s+(?:to|→|->)\s+(.+)$/i); const run=calcRun(m?m[1]:v); const o=calcShow(run,m?m[2]:null);
      CALC.ans=run.q; CALC.ansP=run.prefs; const ob=(v.match(/\(/g)||[]).length-(v.match(/\)/g)||[]).length;
      CALC.hist.unshift({e:v+")".repeat(Math.max(0,ob)),r:o.main,t:Date.now(),label:""}); CALC.hist=CALC.hist.slice(0,200); calcSave();
      inp.value=o.main.replace(/−/g,"-"); $("#calcRes").innerHTML=o.si?"<span class='calc-si'>"+h(o.si)+"</span>":""; recent(); inp.focus(); inp.setSelectionRange(inp.value.length,inp.value.length); }
    catch(e){ fail(e); } }
  function numOf(){ try{ const v=inp.value.trim(); if(!v) return calcShow({q:CALC.ans,prefs:CALC.ansP}).num; return calcEval(v).num; }catch(e){ return null; } }
  // ---- history pane
  function histList(){ const q=CALC.q.trim().toLowerCase(); const list=CALC.hist.map((x,i)=>Object.assign({i},x)).filter(x=>!q||(x.e+" "+x.r+" "+x.label).toLowerCase().indexOf(q)>=0);
    $("#calcHl").innerHTML=list.length?list.map(x=>"<div class='ch-i'><div class='ch-t'>"+(x.label?"<b class='ch-l'>"+h(x.label)+"</b>":"")+"<span class='ch-e'>"+h(x.e)+"</span><b class='ch-r'>= "+h(x.r)+"</b><span class='ch-d'>"+h(x.t?dFmt(x.t,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}):"")+"</span></div>"+
      "<div class='ch-a'><button type='button' data-hu='"+x.i+"' title='"+h(T("Use"))+"' aria-label='"+h(T("Use"))+"'>↩</button><button type='button' data-hc='"+x.i+"' title='"+h(T("Copy"))+"' aria-label='"+h(T("Copy"))+"'>⧉</button><button type='button' data-hf='"+x.i+"' title='"+h(T("Put the result into the box you were typing in"))+"' aria-label='"+h(T("Field"))+"'>→</button><button type='button' data-hn='"+x.i+"' title='"+h(T("Name it"))+"' aria-label='"+h(T("Name it"))+"'>✎</button><button type='button' data-hd='"+x.i+"' title='"+h(T("Delete"))+"' aria-label='"+h(T("Delete"))+"'>×</button></div></div>").join("")
      :"<p class='hint'>"+h(T(CALC.hist.length?"Nothing matches.":"Your calculations are kept here, even after you close the page."))+"</p>";
    $("#calcHn").textContent=CALC.hist.length?"("+CALC.hist.length+")":""; }
  $("#calcHl").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; const k=Object.keys(b.dataset)[0]; const x=CALC.hist[+b.dataset[k]]; if(!x) return;
    if(k==="hu"){ tab("calc"); inp.value=x.r.replace(/−/g,"-"); preview(); inp.focus(); }
    else if(k==="hc") copyText(x.r);
    else if(k==="hf"){ try{ toField(calcEval(x.r.replace(/−/g,"-")).num); }catch(er){ toField(parseFloat(x.r)); } }
    else if(k==="hn"){ const row=b.closest(".ch-i"); const t=row.querySelector(".ch-t"); t.innerHTML="<input class='ch-in' value='"+h(x.label)+"' placeholder='"+h(T("e.g. Slab area, 2nd floor"))+"'>"; const ii=t.querySelector("input"); ii.focus(); let fin=false; const done=()=>{ if(fin) return; fin=true; x.label=ii.value.trim().slice(0,60); calcSave(); histList(); recent(); }; ii.addEventListener("keydown",ev=>{ if(ev.key==="Enter") done(); if(ev.key==="Escape"){ fin=true; histList(); } }); ii.addEventListener("blur",done); }
    else if(k==="hd"){ CALC.hist.splice(+b.dataset.hd,1); calcSave(); histList(); recent(); } });
  $("#calcHq").addEventListener("input",e=>{ CALC.q=e.target.value; histList(); });
  // ---- formulas pane
  function fxPane(){ $("#calcFxs").innerHTML=CF.map(f=>"<button type='button' class='"+(f.id===CALC.fx?"on":"")+"' data-fx='"+f.id+"'>"+h(T(f.n))+"</button>").join("");
    const f=CF.find(x=>x.id===CALC.fx)||CF[0]; const st=f._v||(f._v={}); f.i.forEach(x=>{ if(st[x[0]]==null) st[x[0]]=x[2]; });
    $("#calcFx").innerHTML="<div class='row-fields'>"+f.i.map(x=>"<label class='fld w-sm'><span>"+h(T(x[1]))+"</span><input type='number' step='any' data-fi='"+x[0]+"' value='"+h(st[x[0]])+"'></label>").join("")+"</div><div id='calcFxR'></div>";
    const calc=()=>{ const r=f.f(Object.fromEntries(f.i.map(x=>[x[0],num(st[x[0]])])));
      $("#calcFxR").innerHTML="<div class='fx-r'>"+r.map((x,i)=>"<div class='fx-row'><span>"+h(T(x[0]))+"</span><b class='num notr'>"+h(calcFmt(+x[1].toFixed(4)))+" "+h(T(x[2]))+"</b><span class='fx-a'><button type='button' data-fu='"+i+"' title='"+h(T("Use in calculator"))+"' aria-label='"+h(T("Use in calculator"))+"'>↩</button><button type='button' data-fc='"+i+"' title='"+h(T("Copy"))+"' aria-label='"+h(T("Copy"))+"'>⧉</button><button type='button' data-ff='"+i+"' title='"+h(T("Put the result into the box you were typing in"))+"' aria-label='"+h(T("Field"))+"'>→</button></span></div>").join("")+"</div>";
      $("#calcFxR").querySelectorAll("button").forEach(b=>b.onclick=()=>{ const k=Object.keys(b.dataset)[0]; const x=r[+b.dataset[k]]; const n=calcFmt(+x[1].toFixed(6)); const unit=CF_UNIT[x[2]]||"";
        if(k==="fu"){ tab("calc"); inp.value=n+(unit?" "+unit:""); preview(); inp.focus(); } else if(k==="fc") copyText(n); else toField(n); }); };
    $("#calcFx").querySelectorAll("[data-fi]").forEach(el=>el.addEventListener("input",()=>{ st[el.dataset.fi]=el.value; calc(); }));
    $("#calcFxs").querySelectorAll("[data-fx]").forEach(b=>b.onclick=()=>{ CALC.fx=b.dataset.fx; fxPane(); });
    calc(); }
  function tab(t){ CALC.tab=t; p.querySelectorAll("[data-tab]").forEach(b=>{ b.classList.toggle("on",b.dataset.tab===t); b.setAttribute("aria-selected",b.dataset.tab===t?"true":"false"); }); p.querySelectorAll("[data-pane]").forEach(x=>x.hidden=x.dataset.pane!==t);
    if(t==="hist"){ histList(); $("#calcHq").value=CALC.q; } if(t==="fx") fxPane(); if(t==="calc") inp.focus(); }
  p.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>tab(b.dataset.tab)));
  // ---- keys
  p.querySelector(".calc-keys").addEventListener("click",e=>{ const b=e.target.closest("[data-ck]"); if(!b) return; const k=b.dataset.ck, kind=b.dataset.kind;
    if(kind==="d"||kind==="t"||kind==="op") insert(k);
    else if(kind==="f") insert((CALC.inv&&/^(sin|cos|tan)$/.test(k)?k+"⁻¹":k)+"(");
    else if(kind==="sq") insert("²"); else if(kind==="pow") insert("^"); else if(kind==="fact") insert("!");
    else if(kind==="fn"){ CALC.inv=!CALC.inv; keys(); inp.focus(); }
    else if(kind==="mode"){ CALC.deg=!CALC.deg; calcSave(); keys(); preview(); inp.focus(); }
    else if(kind==="ac"){ inp.value=""; preview(); inp.focus(); }
    else if(kind==="bs"){ const a=inp.selectionStart, b2=inp.selectionEnd; if(a!==b2) insert(""); else if(a>0){ inp.value=inp.value.slice(0,a-1)+inp.value.slice(a); inp.setSelectionRange(a-1,a-1); preview(); inp.focus(); } }
    else if(kind==="eq") equals(); });
  p.querySelector(".calc-units").addEventListener("click",e=>{ const b=e.target.closest("[data-u]"); if(!b) return; const u=b.dataset.u; const before=inp.value.slice(0,inp.selectionStart??inp.value.length); insert(u==="to"?" to ":(/[\d)]$/.test(before)?" ":"")+u); });
  p.querySelector(".calc-memrow").addEventListener("click",e=>{ const b=e.target.closest("[data-mm]"); if(!b) return; const k=b.dataset.mm;
    try{ if(k==="mc"){ CALC.mem=null; toast(T("Memory cleared")); }
      else if(k==="mr"){ if(!CALC.mem) throw new Error("mem"); insert(calcShow({q:CALC.mem,prefs:CALC.memP}).main.replace(/−/g,"-")); }
      else if(k==="m+"||k==="m-"){ const c=current(); const s=k==="m+"?1:-1; if(!CALC.mem){ CALC.mem=Qv(s*c.q.v,c.q.d.slice()); CALC.memP=c.prefs; } else { if(!sameD(CALC.mem,c.q)) throw new Error("units"); CALC.mem=Qv(CALC.mem.v+s*c.q.v,CALC.mem.d); } toast(T("Memory")+": "+calcShow({q:CALC.mem,prefs:CALC.memP}).main); }
      else if(k==="field"){ const n=numOf(); if(n==null) throw new Error("syntax"); toField(n); }
      calcSave(); memBadge(); }catch(er){ fail(er); } });
  inp.addEventListener("input",preview);
  inp.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key==="="){ e.preventDefault(); equals(); } else if(e.key==="Escape"){ closeCalc(); } else if(e.key==="ArrowUp"&&CALC.hist.length&&!inp.value){ e.preventDefault(); inp.value=CALC.hist[0].e; preview(); } });
  $("#calcRecent").addEventListener("click",e=>{ const b=e.target.closest("[data-rh]"); if(b) insert(CALC.hist[+b.dataset.rh].r.replace(/−/g,"-")); });
  $("#calcDrag").addEventListener("click",e=>{ if(!e.target.closest("button")&&p.classList.contains("min")){ p.classList.remove("min"); inp.focus(); } });
  p.addEventListener("click",e=>{ const b=e.target.closest("[data-k]"); if(!b) return; const k=b.dataset.k;
    if(k==="close") closeCalc(); else if(k==="min") p.classList.toggle("min");
    else if(k==="copy"){ const v=inp.value.trim(); let t=""; try{ t=v?calcEval(v).main:(CALC.hist[0]?CALC.hist[0].r:""); }catch(er){ t=CALC.hist[0]?CALC.hist[0].r:""; } if(t) copyText(t.replace(/−/g,"-")); }
    else if(k==="help"){ const hp=$("#calcHelp"); hp.hidden=!hp.hidden; if(!hp.hidden){ hp.innerHTML="<b>"+h(T("Examples"))+"</b><ul class='notr'>"+["5 m to in","10 ft + 6 in to cm","5' 6\" to cm","4 m × 3.5 m","4 m × 3 m × 15 cm to L","2 dunam to m²","3/4 in to mm","120 kg + 3 ton","185 cm to ftin"].map(x=>"<li><button type='button' class='linkbtn' data-ex='"+h(x)+"'>"+h(x)+"</button></li>").join("")+"</ul><p>"+h(T("Units: mm cm m km in ft yd · m² dunam olk ha · m³ L mL gal · g kg ton lb. Write “to” and a unit to convert."))+"</p>";
      hp.querySelectorAll("[data-ex]").forEach(x=>x.onclick=()=>{ inp.value=x.dataset.ex; preview(); inp.focus(); }); } }
    else if(k==="copyall"){ if(CALC.hist.length) copyText(CALC.hist.map(x=>(x.label?x.label+": ":"")+x.e+" = "+x.r).join("\n")); }
    else if(k==="clear"){ if(!CALC.hist.length) return; if(Date.now()-clearArm>3000){ clearArm=Date.now(); b.textContent=T("Tap again to clear"); setTimeout(()=>{ if(b.isConnected) b.textContent=T("Clear"); },3000); return; } CALC.hist=[]; clearArm=0; calcSave(); histList(); recent(); b.textContent=T("Clear"); } });
  // drag by the title bar
  const hd=$("#calcDrag"); hd.addEventListener("pointerdown",e=>{ if(e.target.closest("button")||innerWidth<560) return; const r=p.getBoundingClientRect(); const dx=e.clientX-r.left, dy=e.clientY-r.top; hd.setPointerCapture(e.pointerId);
    const mv=ev=>{ const x=Math.max(4,Math.min(innerWidth-r.width-4,ev.clientX-dx)), y=Math.max(4,Math.min(innerHeight-44,ev.clientY-dy)); p.style.left=x+"px"; p.style.top=y+"px"; p.style.right="auto"; p.style.bottom="auto"; CALC.x=x; CALC.y=y; };
    const up=()=>{ hd.removeEventListener("pointermove",mv); hd.removeEventListener("pointerup",up); }; hd.addEventListener("pointermove",mv); hd.addEventListener("pointerup",up); });
  recent(); keys(); memBadge(); tab(CALC.tab||"calc");
}
function closeCalc(){ const p=document.getElementById("calcPanel"); if(!p) return; p.classList.add("out"); setTimeout(()=>p.remove(),180); }
Object.assign(ACT,{ calc:()=>{ const p=document.getElementById("calcPanel"); if(p&&!p.classList.contains("min")) closeCalc(); else openCalc(); } });
RO_ACTS.add("calc");
// every window gets its own calculator button (the top bar is behind the window)
{ const _ms=modalShell; modalShell=function(title,body,opts){ const m=_ms(title,body,opts); try{ const hd=m.box.querySelector(".modal-h"), x=hd&&hd.querySelector("[data-x]");
    if(hd&&x){ const b=document.createElement("button"); b.type="button"; b.className="icon-btn modal-calc"; b.title=T("Calculator"); b.setAttribute("aria-label",T("Calculator"));
      b.innerHTML="<svg width='17' height='17' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round'><rect x='5' y='3' width='14' height='18' rx='2'/><path d='M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 14.5h.01M12 14.5h.01M16 14.5v3M8 18h.01M12 18h.01'/></svg>";
      b.onclick=e=>{ e.stopPropagation(); openCalc(); }; hd.insertBefore(b,x); } }catch(e){} return m; }; }
