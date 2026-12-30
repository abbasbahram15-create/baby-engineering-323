/* ============================================================
   LANGUAGES — English, Arabic, Sorani Kurdish, Turkish.
   The app renders in English; a watcher translates every piece of text
   that appears on screen using the dictionary below, so nothing in the
   app logic needs to know about languages. Arabic and Kurdish switch the
   page to right-to-left.
   ============================================================ */
const DICT_SRC = %%DICT%%;
const LANGS = {en:"English", ar:"عربي", ckb:"کوردی", tr:"Türkçe"};
const isRTL=lg=>(lg||LANG)==="ar"||(lg||LANG)==="ckb";
let LANG = "en"; let NUMS=false;
try{ NUMS=localStorage.getItem("bios_nums")==="1"; }catch(e){}
try{ const s=localStorage.getItem("bios_lang"); if(LANGS[s]) LANG=s; }catch(e){}
const COUNTED=/^\{0\} (rooms?( added)?|coats?|mm thick|issues|projects|days left|prices saved|open actions)$/; // rows that count something: {0} is a number there, never a name
const LABELLED=/^(Type|Apartment|Floor type) \{0\}$/;   // names the app gives itself: {0} is a letter or a number ("Type A", "Apartment G-B"), so "Type A – 3 bedrooms" stays as typed
const DICT = {ar:new Map(), ckb:new Map(), tr:new Map()}, DICT_LC = {ar:new Map(), ckb:new Map(), tr:new Map()}, PATS = {ar:[], ckb:[], tr:[]};
(function(){
  DICT_SRC.split("\n").forEach(line=>{
    const p=line.split("|"); if(p.length<3) return; const en=p[0].trim();
    [["ar",p[1]],["ckb",p[2]],["tr",p[3]||""]].forEach(([lg,tx])=>{
      tx=tx.trim(); if(!tx) return;
      if(en.indexOf("{0}")>=0){
        let src=en.replace(/[.*+?^$()|[\]\\]/g,"\\$&").replace(/\{(\d)\}/g,"(.+?)");
        if(LABELLED.test(en)) src=src.replace("(.+?)","([A-Z]{0,2}\\d{0,3}(?:-[A-Z\\d]{1,3})?|\\{0\\})");
        if(en.indexOf("{0}")===0) src=(COUNTED.test(en)?"([\\d.,]+|\\{0\\})":"(.+)")+src.slice(5); // a leading name takes everything up to the fixed tail; a count only a number ("Living room" is a name)
        const re=new RegExp("^"+src+"$");
        PATS[lg].push({re,tx,n:(en.match(/\{\d\}/g)||[]).length,w:en.replace(/\{\d\}/g,"").length});
      } else { DICT[lg].set(en,tx); DICT_LC[lg].set(en.toLowerCase(),tx); }
    });
  });
  PATS.ar.sort((a,b)=>b.w-a.w); PATS.ckb.sort((a,b)=>b.w-a.w); PATS.tr.sort((a,b)=>b.w-a.w);
})();
const trCache = {ar:new Map(), ckb:new Map(), tr:new Map()};
const NUMISH = /^[\s\d.,:%×x+\-−=≈$€()\/·Ø²³#]*$/;
function trCore(s, lg){
  if(!s || NUMISH.test(s)) return s;
  const d=DICT[lg].get(s); if(d!=null) return d;
  const dl=DICT_LC[lg].get(s.toLowerCase()); if(dl!=null) return dl;
  let m;
  if((m=s.match(/^([\d.,]+)\s+(pcs|bag|roll|L|kg|m2|m3|mL|No\.|set)\s+(.+)$/))) return m[1]+" "+trCore(m[2],lg)+" "+trCore(m[3],lg);
  for(const p of PATS[lg]){ const m=s.match(p.re); if(m){ let out=p.tx; for(let i=1;i<=p.n;i++){ out=out.split("{"+(i-1)+"}").join(trCore(m[i],lg)); } return out; } }
  if((m=s.match(/^(.*\S) \(([^()]*)\)$/))) return trCore(m[1],lg)+" ("+trCore(m[2],lg)+")";
  if((m=s.match(/^([—›·+]\s+)(.+)$/))){ const a=trCore(m[2],lg); if(a!==m[2]) return m[1]+a; }
  if((m=s.match(/^(.*\S)\s*:$/))){ const a=trCore(m[1],lg); if(a!==m[1]) return a+":"; }
  for(const sep of [" · "," › "," — ",", "," + "]){ if(s.indexOf(sep)>0){ const parts=s.split(sep);
    // prefer the longest leading piece that is a known name ("Acrylic emulsion paint — matt" before "Acrylic emulsion paint")
    for(let k=parts.length-1;k>=1;k--){ const head=parts.slice(0,k).join(sep); const th=trCore(head,lg); if(th!==head) return th+sep+trCore(parts.slice(k).join(sep),lg); }
    const tp=parts.map(x=>trCore(x,lg)); if(tp.some((x,i)=>x!==parts[i])) return tp.join(sep); } }
  if((m=s.match(/^([\d.,]+)\s+(\S+)\s+(.+)$/))) return m[1]+" "+trCore(m[2],lg)+" "+trCore(m[3],lg);
  if((m=s.match(/^(.+?)\s+([\d.,]+)\s*(m²|m2|m3|mL|m|mm|cm|kg|L|No\.|pcs|set|LS)$/))){ const a=trCore(m[1],lg); if(a!==m[1]) return a+" "+m[2]+" "+trCore(m[3],lg); }
  return s;
}
const RM_OLD=/Ready-mix alternative ?/g;   // the name stored since version 1; people read "Ready-mix concrete"
// a rate is read from left to right in every language: on a right-to-left page "1 EUR = 1.08 USD" without marks is drawn "EUR = 1.08 USD 1", the opposite rate
const RATE_TX=/(^|[^\u2066\w.,])(1 [A-Z]{3} = (?:…|[\d.,]+)(?: [A-Z]{3})?)/g;
const rateLtr=s=>s.indexOf(" = ")<0?s:s.replace(RATE_TX,"$1\u2066$2\u2069");
function trTo(s, lg, raw){
  if(s!=null&&RM_OLD.test(s)) s=String(s).replace(RM_OLD,"Ready-mix concrete ");
  if(lg==="en" || s==null) return s;
  s=String(s); let out=trCache[lg].get(s);
  if(out==null){ const mm=s.match(/^(\s*)([\s\S]*?)(\s*)$/); out=mm[1]+trCore(mm[2],lg)+mm[3]; if(isRTL(lg)) out=rateLtr(out); if(trCache[lg].size<20000) trCache[lg].set(s,out); }
  return (NUMS && !raw && lg===LANG && isRTL(lg)) ? toArDigits(out) : out;
}
function dateLocale(){ return LANG==="en"?"en-US":LANG==="tr"?"tr-TR":"ar-IQ"+(NUMS?"":"-u-nu-latn"); }
// the one way a date becomes text. Browsers have no Kurdish dates (they silently use the phone's own language), so Kurdish is written from the date's numbers
function dFmt(d,o){ d=new Date(d); return LANG==="ckb"?ckbDate(d,o):o?d.toLocaleString(dateLocale(),o):d.toLocaleDateString(dateLocale()); }
// an Arabic day ("3 كانون الأول 2026") begins with a number: after a name in Latin letters, or in a left-to-right cell, that number would jump away from its month. The marks keep the day together
const dayMark=s=>s&&LANG==="ar"?"\u2067"+s+"\u2069":s;
// "from → to" of two finished dates: number-only dates would be drawn end first on a right-to-left page, so Kurdish keeps the pair together, left to right
function datePair(a,b){ return LANG==="ckb"?"\u2066"+a+" → "+b+"\u2069":a+(LANG==="ar"?" – ":" → ")+b; }   // the arrow would point back to the first day on an Arabic page
function T(s){ return trTo(s, LANG); }

/* translate the live page */
const SKIP_TAGS = {SCRIPT:1,STYLE:1,TEXTAREA:1,CANVAS:1};
const ATTRS = ["placeholder","title","aria-label"];
function trNode(n){
  if(n.nodeType===3){
    const p=n.parentNode; if(!p || SKIP_TAGS[p.nodeName] || (p.closest && p.closest(".notr"))) return;
    if(n.__out!==undefined && n.nodeValue===n.__out) return;
    n.__src = n.nodeValue; const out=T(n.__src); n.__out=out; if(out!==n.nodeValue) n.nodeValue=out;
  } else if(n.nodeType===1){
    if(SKIP_TAGS[n.nodeName] || (n.classList && n.classList.contains("notr"))) return;
    ATTRS.forEach(a=>{ if(n.hasAttribute(a)){ const k="__a_"+a; const cur=n.getAttribute(a); if(n[k+"o"]!==cur){ n[k]=cur; const o=T(cur); n[k+"o"]=o; if(o!==cur) n.setAttribute(a,o); } } });
    for(let c=n.firstChild;c;c=c.nextSibling) trNode(c);
  }
}
function retranslateAll(){
  // put every node back to its source text, then translate into the new language
  const walk=n=>{ if(n.nodeType===3){ if(n.__src!==undefined && n.nodeValue===n.__out){ n.nodeValue=n.__src; } n.__out=undefined; }
    else if(n.nodeType===1){ ATTRS.forEach(a=>{ const k="__a_"+a; if(n[k]!==undefined && n.getAttribute(a)===n[k+"o"]){ n.setAttribute(a,n[k]); } n[k+"o"]=undefined; }); for(let c=n.firstChild;c;c=c.nextSibling) walk(c); } };
  walk(document.body); trNode(document.body);
}
function applyDir(){
  const rtl = isRTL();
  document.documentElement.setAttribute("dir", rtl?"rtl":"ltr");
  document.documentElement.setAttribute("lang", LANG==="ckb"?"ckb":LANG);
  document.body.classList.toggle("rtl", rtl);
  const nb=document.getElementById("numBtn"); if(nb){ nb.hidden=!rtl; nb.classList.toggle("on",NUMS); }
}
/* a narrow tile may put the currency and the amount on two lines, but never cuts a number in two ("IQD 48,341,3 / 60") */
function numBreaks(n){
  if(n.nodeType!==1) return;
  (n.matches("b.num")?[n]:n.querySelectorAll("b.num")).forEach(b=>{ for(let c=b.firstChild;c;c=c.nextSibling){ if(c.nodeType!==3) continue;
    const i=c.nodeValue.search(/[^\d\s]\u00A0(?=[\d\u0660-\u0669])/); if(i<0) continue; const rest=c.splitText(i+2); b.insertBefore(document.createElement("wbr"),rest); } });
}
let trObserver=null;
function startTranslator(){
  applyDir();
  trNode(document.body);
  numBreaks(document.body);
  trObserver=new MutationObserver(muts=>{
    for(const m of muts) if(m.type==="childList") m.addedNodes.forEach(numBreaks);
    if(LANG==="en") return;
    for(const m of muts){
      if(m.type==="childList") m.addedNodes.forEach(trNode);
      else if(m.type==="characterData") trNode(m.target);
      else if(m.type==="attributes") trNode(m.target);
    }
  });
  trObserver.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
}
function setNums(on){ NUMS=!!on; try{ localStorage.setItem("bios_nums",NUMS?"1":"0"); }catch(e){} retranslateAll(); const b=document.getElementById("numBtn"); if(b) b.classList.toggle("on",NUMS); }
function setLang(lg){
  if(!LANGS[lg]) return; LANG=lg;
  try{ localStorage.setItem("bios_lang",lg); }catch(e){}
  applyDir(); retranslateAll();
  const sel=document.getElementById("langSel"); if(sel) sel.value=lg;
}
