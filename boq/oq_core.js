/* ============================================================
   v3.2.2 — the rules of the waiting list
   A change that is not on the server yet lives on this device under a key of its own:
     babyQe_<person>|<id>   waiting to be sent ({st:"now"} = a direct save is under way)
     babyQx_<person>|<id>   the server refused it: stays listed until the person decides
     babyQl_<person>        the tab that is sending just now
     babyQ_<person>         the list of 3.2.1 and older, taken over; babyQi_<person> = which of its entries were taken
   The id gives the order: 14 digits time . 5 digits counter . mark of the tab.
   OQ.length = how many wait: the stored contract asks for it before it fixes the bill (features.js, features2.js).
   Nothing here touches the page: storage, clock, network and messages come in through env
   (features13.js in the app, tests/oq_core.test.js in the tests).
   ============================================================ */
const OQ_YOUNG=20000, OQ_LEASE=25000, OQ_STUCK=90000;
// writes the app makes by itself: when they are refused there is nothing the person could do about them
const OQ_SUMS=new Set(["grandPair","grandTotal","directTotal","totalArea","roomCount","floorCount","unitCount","updatedAt","progressPct","sum","fxAt","progNote","siteV","concChk","siteChunks","shareChunks"]), OQ_MARK=new Set(["paidBy"]), OQ_SEEN=new Set(["lastSeenAt","lang","errAt","errN"]);
function oqQuiet(o){ const p=o.path, only=set=>o.op==="update"&&Object.keys(o.data||{}).every(k=>set.has(k));
  return /\/(log|err)\/[^/]+$/.test(p)||o.op!=="delete"&&(/^sh\/[^/]+\/x\/(?!a\/)/.test(p)||/^w\/[^/]+\/x\/(meta|c\d+)$/.test(p))
    ||/^(u\/[^/]+\/p\/[^/]+|t\/[^/]+\/x\/meta)$/.test(p)&&only(OQ_SUMS)||/\/certs\/[^/]+$/.test(p)&&only(OQ_MARK)||/^u\/[^/]+$/.test(p)&&only(OQ_SEEN); }
// published copies, always written whole: only the newest one has to be sent
const oqWhole=o=>o.op==="set"&&(/^w\/[^/]+\/x\/(meta|c\d+)$/.test(o.path)||/^sh\/[^/]+\/x\/(?!a\/)/.test(o.path));
const oqHash=s=>{ let a=0x811c9dc5,b=0x1000193; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c,0x01000193); b=Math.imul(b+c,0x5bd1e995)^(b>>>13); } return (a>>>0).toString(36)+(b>>>0).toString(36); };
const oqCopy=v=>v==null?null:JSON.parse(JSON.stringify(v));
// ---------- "Try again" ----------
// What the server held when a change was refused is kept with it as marks (was: field -> mark, null = no record, missing = it could not be read).
// Before the change is sent again, oqAgain compares them with what the server holds now: work saved later is never written over without a question.
const oqMark=v=>oqHash(JSON.stringify(v===undefined?null:v,(k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.keys(x).sort().reduce((a,n)=>{ a[n]=x[n]; return a; },{}):x));
const oqMarks=d=>{ if(d==null) return null; const m={}; Object.keys(d).forEach(k=>{ m[k]=oqMark(d[k]); }); return m; };
const oqTech=k=>OQ_SUMS.has(k)||/^(at|by|sortOrder)$|(At|By)$/.test(k);   // written along by the app: nobody is asked about them
// {o}: send this (it may hold less than the change did) | {skip}: nothing left to send | {ask:{field:[his value, saved now]}} | {ask:"gone"}: the record was deleted
const oqMade=p=>/\/att\/[^/]+$/.test(p);   // a day of attendance: the first mark makes its record (send in features13.js)
function oqAgain(o,cur){ const was=o.was, d=o.data||{}, same=k=>was!=null&&was[k]===(k in cur?oqMark(cur[k]):undefined);
  if(cur==null) return o.op==="delete"?{skip:1}:o.op==="update"&&!oqMade(o.path)?{ask:"gone"}:{o};
  if(o.op==="delete") return o.yes||was&&Object.keys(Object.assign({},was,cur)).every(k=>oqTech(k)||same(k))?{o}:{ask:{}};
  if(!o.yes&&was&&Object.keys(Object.assign({},was,cur)).every(same)) return {o};   // nothing happened since
  const diff=Object.keys(d).filter(k=>!(k in cur)||oqMark(cur[k])!==oqMark(d[k])), later=k=>k in cur&&!same(k), ask={}; let send=diff;
  if(!o.yes){ if(o.op==="set"&&was===null) send=diff.filter(k=>!(k in cur));   // a new record that somebody has gone on with: only what is missing in it
    else { diff.forEach(k=>{ if(later(k)&&!oqTech(k)&&!(o.fill||[]).includes(k)) ask[k]=[d[k],cur[k]]; }); if(Object.keys(ask).length) return {ask}; send=diff.filter(k=>!later(k)); } }
  if(!send.length) return {skip:1}; const x={}; send.forEach(k=>{ x[k]=d[k]; }); return {o:Object.assign({},o,{op:"update",data:x})}; }

// ---------- Undo ----------
// What one step did to one record: {path, old, now, f}. old = what stood there before, now = what the step left there (null = no record),
// f = the fields it wrote (null = it made or deleted the record; then old and now are the whole record).
// A step is taken back as a whole, and only while everything it wrote still stands there: what somebody else saved later is never written over.
// Sums and stamps that the app writes along do not count for that: they stay as the last one left them.
const UG_KEYS=new Set(["siteKey","siteOld","shareKey","clientKey","teamKey","teamOwner","teamSince","curs","convJob"]);   // links, keys and currencies of a project: never taken back
// An issued certificate is a paper (below): only its issuing and the marks of its payment are taken back. The issuing (o.rest) only while nothing else in it has changed since:
// it may be paid by now, or the draft may hold other percentages than the ones that were issued
const oqCert=p=>/\/certs\/[^/]+$/.test(p), ugRest=(d,f)=>oqMark(ugPick(d,Object.keys(d).filter(k=>!f.includes(k)&&!/^updated(At|By)$/.test(k))));
const ugSame=(a,b)=>oqMark(a)===oqMark(b), ugPick=(d,f)=>{ const o={}; f.forEach(k=>{ if(k in d) o[k]=oqCopy(d[k]); }); return o; };
// what is known of a record after one more write of the step: w = the whole record, otherwise d holds the fields written
function ugNow(n,op,data){ if(op!=="update") return {w:true,d:op==="delete"?null:oqCopy(data)}; return n&&n.d?{w:n.w,d:Object.assign({},n.d,oqCopy(data))}:{w:false,d:oqCopy(data)}; }
// null = the step changed nothing here. proj: the record of the project itself
function ugOp(path,old,n,proj){ if(!n) return null; if(old===null||n.d===null) return old===null&&n.d===null?null:{path,old,now:n.d,f:null};
  const f=[...new Set((n.w?Object.keys(old):[]).concat(Object.keys(n.d)))].filter(k=>!(proj&&UG_KEYS.has(k))&&!ugSame(old[k],n.d[k])); return f.length?Object.assign({path,old:ugPick(old,f),now:ugPick(n.d,f),f},oqCert(path)&&f.includes("status")?{rest:ugRest(old,f)}:null):null; }
const ugSums=op=>!!op.f&&op.f.every(k=>OQ_SUMS.has(k));   // a step of such records only is no step for the button
// cur = what stands there now. {no}: changed later, nothing may be taken back | {act:"set"|"update"|"delete", data, redo} | {}: nothing to do here. sums: somebody else counted meanwhile
function ugBack(op,cur){ const path=op.path, whole=(a,b)=>Object.keys(Object.assign({},a,b)).every(k=>OQ_SUMS.has(k)||/^(at|by|sortOrder|updatedBy)$/.test(k)||ugSame(a[k],b[k]));
  if(!op.f){ if(op.old===null) return cur===null?{}:whole(op.now,cur)?{act:"delete",redo:{path,old:oqCopy(cur),now:null,f:null}}:{no:true};
    return cur===null?{act:"set",data:oqCopy(op.old),redo:{path,old:null,now:oqCopy(op.old),f:null}}:whole(op.old,cur)?{}:{no:true}; }
  if(cur===null||(op.rest===undefined?oqCert(path)&&cur.status==="issued"&&!op.f.every(k=>OQ_PAID.has(k)):ugRest(cur,op.f)!==op.rest)) return {no:true}; const own=op.f.some(k=>!oqTech(k)), f=[]; let sums=false;
  for(const k of op.f){ if(ugSame(cur[k],op.old[k])) continue; if(ugSame(cur[k],op.now[k])){ f.push(k); continue; } if(OQ_SUMS.has(k)) sums=sums||k!=="updatedAt"; else if(!own||!oqTech(k)) return {no:true}; }
  if(!f.length) return {sums}; const data=ugPick(op.old,f), gone=f.filter(k=>!(k in op.old)), redo={path,old:ugPick(cur,f),now:ugPick(op.old,f),f}; if(op.rest!==undefined) redo.rest=ugRest(cur,f);
  if(!gone.length) return {act:"update",data,redo,sums}; const d=Object.assign(oqCopy(cur),data); gone.forEach(k=>{ delete d[k]; }); return {act:"set",data:d,redo,sums}; }

// ---------- An issued certificate is a paper, a rejected report is closed ----------
// A page that still shows the draft (left open on another device, or without signal) does not change it any more, issue it again or delete it ({draft:1} comes with that button).
// What is said about its payment goes through, and the deletion of a whole project. Undo and Redo of the issuing are sent only while the certificate is still the one they looked at (o.as below).
// The same for the correction and the withdrawal of a report the office has rejected meanwhile; what the office itself decides goes through.
// oqPaper: such a change is looked at once more on the server before it is sent. oqShut: why it is not sent
const OQ_PAID=new Set(["paidAt","paidBy","paidNote"]), OQ_ISSUED="the certificate is issued", oqRep=p=>/^w\/[^/]+\/x\/r\/[^/]+$/.test(p);
const oqPaper=o=>{ const d=o.data||{}; return oqCert(o.path)?o.op==="delete"&&!!d.draft||o.op==="set"&&d.status==="draft"||o.op==="update"&&!Object.keys(d).every(k=>OQ_PAID.has(k)):oqRep(o.path)&&o.op==="update"&&(d.corrAt!=null||d.wdAt!=null); };
const oqShut=(o,cur)=>!cur?"":oqCert(o.path)?cur.status==="issued"?"issued":"":cur.status==="rejected"?"rejected":"";
const oqStands=(o,cur)=>!!cur&&o.op==="update"&&Object.keys(o.data).every(k=>ugSame(cur[k],o.data[k]));   // the server had taken it, only the answer was lost

// ---------- The site link is reset ----------
// What a record at the old link still has to bring to its copy at the new one: {set} = it is missing there, {update} = what was changed at the old link after it was copied, null = nothing.
// had = the record as it was copied; what was changed at both links stays as it is at the new one. Without had (an interruption since then) what is missing at the new one comes along, and of
// what differs the record with the later time stands
const siteStamp=d=>Object.keys(d).reduce((m,k)=>typeof d[k]==="number"&&/^at$|At$/.test(k)?Math.max(m,d[k]):m,0);
function siteLate(old,now,had){ if(!now) return {set:old}; const f=had?Object.keys(old).filter(k=>!ugSame(old[k],had[k])&&ugSame(now[k],had[k])):(later=>Object.keys(old).filter(k=>!(k in now)||later&&!ugSame(old[k],now[k])))(siteStamp(old)>siteStamp(now));
  return f.length?{update:ugPick(old,f)}:null; }

// ---------- a change holds more than what was typed ----------
// All percentages of a draft certificate stand in one field, and its terms are written together. o.lines = {field:{line:value}}: only these lines were typed (null = the line goes);
// o.fill = fields that are only written along for a draft that does not have them. All else stays as the server has it when the change is sent: a colleague may have typed there meanwhile
function oqData(o,cur){ if(!cur||!o.lines&&!o.fill) return o.data; const d=Object.assign({},o.data); (o.fill||[]).forEach(k=>{ if(cur[k]!=null) delete d[k]; });
  Object.keys(o.lines||{}).forEach(f=>{ const x=Object.assign({},cur[f]), L=o.lines[f]; Object.keys(L).forEach(k=>{ if(L[k]===null) delete x[k]; else x[k]=L[k]; }); d[f]=x; }); return d; }
const oqLines=(was,now)=>{ const a=was||{}, b=now||{}, L={}; Object.keys(Object.assign({},a,b)).forEach(k=>{ if(!(k in b)) L[k]=null; else if(a[k]!==b[k]) L[k]=b[k]; }); return L; };
const oqTyped=o=>{ const d=Object.assign({},o.data,o.lines); (o.fill||[]).forEach(k=>delete d[k]); return d; };   // what the person himself entered, for the list "Not saved"

function oqMake(env){
  const S=env.storage, TAB=env.tab, now=env.now, me=()=>env.uid()||"", K=(k,u)=>k+"_"+u+"|", byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
  let all=[], waiting=[], bad=[], state="", last="", busy=null, sending="", held=null;
  const mem=new Map(), badMem=new Map(), fly=new Set(), chain=new Map(), taken=new Set(); let cache=new Map();
  // ---------- storage ----------
  const raw=n=>{ try{ return S.getItem(n); }catch(e){ return null; } }, store=(n,s)=>{ try{ S.setItem(n,s); return true; }catch(e){ return false; } }, del=n=>{ try{ S.removeItem(n); }catch(e){} };
  const names=p=>{ const out=[]; try{ for(let i=0;i<S.length;i++){ const n=S.key(i); if(n&&n.indexOf(p)===0) out.push(n); } }catch(e){} return out; };
  // no room: older versions of the same published copy go first, then the offline copies of site data, the largest first. Nothing else is touched (the days of attendance neither: the next tick is written on top of that copy), and what did not help comes back
  function put(n,s,older){ if(store(n,s)) return true; const gone=[]; let copies=false;
    for(const [k,copy] of (older||[]).map(k=>[k,false]).concat(names("babyC_w/").filter(k=>!/\/x\/att\//.test(k)).map(k=>[k,(raw(k)||"").length]).sort((a,b)=>b[1]-a[1]).map(x=>[x[0],true]))){
      const v=raw(k); if(v==null) continue; gone.push([k,v]); del(k); copies=copies||copy; if(store(n,s)){ if(copies) env.onFreed(); return true; } }
    gone.reverse().forEach(x=>store(x[0],x[1])); return false; }
  function readAll(k,fresh){ const p=K(k,me()), out=[]; names(p).forEach(n=>{ const s=raw(n); if(s==null) return; let c=cache.get(n); if(!c||c.s!==s){ let o=null; try{ o=JSON.parse(s); }catch(e){} c={s,o:o&&o.id&&o.path&&o.op&&o.by===me()?o:null}; } fresh.set(n,c); if(c.o) out.push(c.o); }); return out; }
  // ---------- the list of 3.2.1 ----------
  // An open tab of 3.2.1 keeps its list in memory and writes it whole again: what was taken once is not taken a second time.
  // Entries that find no room stay in the old list and are sent from there.
  const oldKey=()=>"babyQ_"+me();
  function takeOld(){ const s=raw(oldKey()); if(s==null) return []; let L=null; try{ L=JSON.parse(s); }catch(e){} if(!Array.isArray(L)||!L.length){ del(oldKey()); return []; }
    try{ (JSON.parse(raw("babyQi_"+me())||"[]")).forEach(x=>taken.add(x)); }catch(e){}
    // a draft certificate deleted there: only while it is a draft (oqPaper), not when the whole project goes
    const gone=new Set(L.filter(o=>o&&o.op==="delete").map(o=>o.path)), only=o=>o.op==="delete"&&o.data==null&&oqCert(o.path)&&!gone.has(o.path.replace(/\/certs\/[^/]+$/,""))?{draft:1}:o.data==null?null:o.data;
    let t=0; const n={}, left=[]; L.forEach((o,i)=>{ if(!o||!o.path||!o.op) return; const f0=(+o.t||0)+"."+oqHash(o.path+"|"+o.op+"|"+JSON.stringify(o.data==null?null:o.data)), f=f0+"."+(o.n0!=null?o.n0:n[f0]=n[f0]==null?0:n[f0]+1);
      t=o.at0?Math.max(t,o.at0[0]):Math.max(t,+o.t||0); const at=o.at0||[t,i]; if(taken.has(f)) return;
      left.push({f,i,src:Object.assign({},o,{at0:at,n0:+f.split(".")[2]}),o:{id:String(at[0]).padStart(14,"0")+"."+String(at[1]).padStart(5,"0")+".old"+oqHash(f),by:me(),path:o.path,op:o.op,data:only(o),t:+o.t||0,old:f}}); });
    const keep=()=>{ if(!left.length) del(oldKey()); else store(oldKey(),JSON.stringify(left.map(x=>x.src)))||store(oldKey(),JSON.stringify(left.map(x=>L[x.i]))); store("babyQi_"+me(),JSON.stringify([...taken].slice(-2000))); };
    let moved=L.length-left.length;
    while(left.length){ const x=left[0], o=Object.assign({},x.o); delete o.old; if(!store(K("babyQe",me())+o.id,JSON.stringify(o))){ if(!moved) break; keep(); moved=0; continue; } taken.add(x.f); left.shift(); moved++; }
    if(moved) keep();
    return left.map(x=>x.o); }
  function tookOld(o){ taken.add(o.old); takeOld(); }
  // ---------- the list ----------
  // a direct save under way: in this tab we know; of another tab we believe it for 20 seconds (a clock set back does not count as "just begun")
  const young=o=>{ if(o.st!=="now") return false; if(o.tab===TAB) return fly.has(o.id); const a=now()-(o.s||o.t); return a>=-2000&&a<=OQ_YOUNG; };
  function load(){ const u=me(); if(!u){ all=[]; waiting=[]; bad=[]; return; }
    const home=(m,k)=>{ for(const o of [...m.values()]) if(o.by===u){ if(!store(K(k,u)+o.id,JSON.stringify(o))) break; m.delete(o.id); } }; home(mem,"babyQe"); home(badMem,"babyQx");
    const old=takeOld(), fresh=new Map(), mine=(m,k)=>readAll(k,fresh).filter(o=>!m.has(o.id)).concat([...m.values()].filter(o=>o.by===u));
    all=mine(mem,"babyQe").concat(old).sort(byId); bad=mine(badMem,"babyQx").sort(byId); cache=fresh; waiting=all.filter(o=>!young(o)); if(state&&!all.length) state=""; }
  // always behind the last entry, also after the clock was set back
  function newId(){ let t=now(), n=0; const top=[all.length?all[all.length-1].id:"",last].sort()[1]; if(top&&+top.slice(0,14)>=t){ t=+top.slice(0,14); n=parseInt(top.slice(15,20),10)+1; if(n>99999){ t++; n=0; } } return last=String(t).padStart(14,"0")+"."+String(n).padStart(5,"0")+"."+TAB; }
  function drop(o){ if(o.old) return tookOld(o); mem.delete(o.id); del(K("babyQe",o.by)+o.id); }
  const has=o=>{ load(); return all.some(x=>o.old?x.old===o.old:x.id===o.id); };
  function setState(s,e){ const was=state; state=s; if(s!==was||s) env.onState(s,was,e); }
  // the note of a save under way; it asks for no room of others
  function note(o){ o.st="now"; o.s=now(); if(store(K("babyQe",o.by)+o.id,JSON.stringify(o))) mem.delete(o.id); else mem.set(o.id,o); }
  function keep(o){ delete o.st; delete o.s; const older=oqWhole(o)?all.filter(x=>x.path===o.path&&x.id<o.id&&x.id!==sending&&!young(x)&&oqWhole(x)):[];
    if(put(K("babyQe",o.by)+o.id,JSON.stringify(o),older.filter(x=>!x.old&&!mem.has(x.id)).map(x=>K("babyQe",x.by)+x.id))){ mem.delete(o.id); older.forEach(drop); } else { mem.set(o.id,o); env.onFull(); }
    load(); env.changed(); env.soon(); }
  function refuse(o,e){ const r=Object.assign({},o,e?{why:String(e&&e.message||e||"").slice(0,500),code:String(e&&e.code||""),status:e&&e.status!=null?e.status:null,at:now()}:null); ["st","s","re","old","yes"].forEach(k=>delete r[k]);
    const n=K("babyQx",o.by)+o.id, s=JSON.stringify(r); if(store(n,s)){ drop(o); return; } drop(o); if(!put(n,s)){ badMem.set(o.id,r); env.onFull(); } }
  // the new record a change belongs to, when the server refused that one: the change has the same reason and can be sent with it. It is not "gone"
  const newOf=o=>o.op==="update"&&bad.find(b=>b.path===o.path&&b.op==="set"&&!b.was&&b.t<=o.t)||null, whyOf=b=>({message:b.why,code:b.code,status:b.status});
  // the server has it now: what the page knows of the server follows
  const took=o=>{ if(env.took) env.took(o); };
  // a refused change went through after all: for the other refused ones of that record, entered after it, that is not "changed later"
  function known(o){ load(); bad.forEach(b=>{ if(b.path!==o.path||b.t<o.t) return; if(o.op!=="delete"&&b.ask==="gone") delete b.ask; else if(b.was===undefined) return; if(o.op==="delete") b.was=null; else if(b.was!==undefined) b.was=Object.assign({},o.op==="set"?null:b.was,oqMarks(o.data)); if(badMem.has(b.id)) return; store(K("babyQx",b.by)+b.id,JSON.stringify(b)); }); }
  // ---------- sending ----------
  // one change, tried: "ok" | "net" (no answer) | "signin" | "other" (another person is signed in) | "closed" (the account) | "refused"
  // cur: what stands there, when the server said so just before (undefined = not known; what a page only remembers does not count). more: the server had something this page did not know
  async function attempt(o,direct,mine,cur){ const as=!!env.peek&&o.as!==undefined, paper=!!env.peek&&oqPaper(o), look=as||paper||!direct&&o.re&&env.peek; let more=false; const other=async()=>{ const w=await env.who(direct); return w==null?"":w===""?"signin":w!==o.by||o.by!==me()?"other":""; };
    for(let n=0;;n++){ const w=await other(); if(w&&!(w==="signin"&&!n)) return {r:w}; let e=null, r=w;
      if(!w) try{ if(!direct&&o.link&&env.peek){ const p=await env.peek({path:o.link[0]}); if(!mine()) return {r:"net"}; if(!p||p[o.link[1]]!==o.path.split("/")[1]) return {r:"ok",gone:1}; }
        if(look&&cur===undefined) cur=await env.peek(o); if(look&&!direct&&!mine()) return {r:"net"};
        const shut=as?oqMark(cur)===o.as?"":"moved":paper&&oqShut(o,cur), a=shut?oqStands(o,cur)?{skip:1}:{ask:shut}:!direct&&o.re&&look?oqAgain(o,cur):{o}; if(a.ask) return {r:"ask",ask:a.ask};
        if(a.o){ const d=look?oqData(a.o,cur):a.o.data; if(d!==a.o.data){ const all=Object.assign({},cur,d); more=Object.keys(o.data).some(k=>!ugSame(all[k],o.data[k])); a.o=Object.assign({},a.o,{data:d}); } await env.send(a.o); } return {r:"ok",o:a.o,more}; }catch(x){ e=x; r=env.saveErr(e); }
      if(r==="signin"&&!n){ const x=await env.renew(); if(x==="ok"){ if(direct){ if(!o.once) note(o); } else if(!mine()) return {r:"net",e}; continue; } return {r:x==="net"?"net":"signin",e}; }
      if(r==="refused"){ const w2=await other(); if(w2) return {r:w2,e}; const a=await env.account(e); if(a!=="open") return {r:a,e}; }
      return {r,e}; } }
  // a save from the screen: goes out at once when nothing waits, otherwise joins the list. Throws only when the server refuses it
  // first(id,waits): what has to happen before it is sent (Undo looks up the old value). The change is written down on the device before that
  // how: {lines, fill} (oqData), or {once:1, as}: now or not at all, and only while the record still has the mark as. So Undo writes into a certificate: kept for later, it would meet one that
  // is paid by then, or that a later one rests on. {link:[record of the project, field]}: a copy for a link; what has waited is left out when the project does not have that link any more (linkNow in actions.js)
  async function write(path,op,data,first,how){ load(); const before=chain.get(path), o=Object.assign({id:newId(),by:me(),tab:TAB,path,op,data:oqCopy(data),t:now()},oqCopy(how));
    if(o.once){ if(waiting.length||state||!env.online()) throw new Error("offline"); const p=now1(o,before), quiet=p.catch(()=>{}); chain.set(path,quiet); try{ await p; }finally{ if(chain.get(path)===quiet) chain.delete(path); } return; }
    if(waiting.length||state||!env.online()||(!before&&all.some(x=>x.path===path))){ const f=first&&first(o.id,true); keep(o); if(f) await f.catch(()=>{}); return; }
    fly.add(o.id); note(o); load(); const p=direct(o,before,first), quiet=p.catch(()=>{}); chain.set(path,quiet);
    try{ await p; }finally{ fly.delete(o.id); if(chain.get(path)===quiet) chain.delete(path); load(); env.changed(); if(waiting.length&&!all.some(x=>x.id===o.id)) flush(); } }   // what came in behind it goes at once; without an answer the timer tries again
  async function now1(o,before){ await before; const x=await attempt(o,true); if(x.r==="ok"){ took(x.o||o); setState(""); return; } if(!/^(net|ask|refused)$/.test(x.r)) setState(x.r,x.e); throw x.e||Object.assign(new Error(x.ask?"not sent: "+x.ask:"offline"),x.ask?{code:x.ask}:null); }
  async function direct(o,before,first){ let cur;
    if(first) try{ cur=await first(o.id,false); }catch(e){}
    if(before||first){ await before; if(!has(o)&&now()-o.s>OQ_YOUNG) return; if(state||!env.online()||waiting.some(x=>x.id<o.id)) return keep(o); note(o); }   // two quick saves of one record go one after the other
    const x=await attempt(o,true,null,before?undefined:cur); if(x.r==="ok"){ drop(o); took(x.o||o); setState(""); return; } if(x.r==="refused"||x.r==="ask"){ drop(o); throw x.e||Object.assign(new Error(x.ask==="issued"?OQ_ISSUED:"not sent: "+x.ask),{code:x.ask}); }
    if(!has(o)&&now()-o.s>OQ_YOUNG) return;   // another tab found the note after 20 seconds and has sent it
    keep(o); if(x.r!=="net") setState(x.r,x.e); }
  // one tab sends at a time: by the lock of the browser, or by a note with an end time where there are no locks
  async function one(fn){ const L="babyQl_"+me(), read=()=>{ try{ return JSON.parse(raw(L)||"null"); }catch(e){ return null; } }, take=()=>{ if(!store(L,JSON.stringify({tab:TAB,until:now()+OQ_LEASE}))) del(L); };
    const mine=()=>{ const l=read(); if(l&&l.tab!==TAB) return false; take(); return true; }, run=async()=>{ take(); try{ await fn(mine); }finally{ const l=read(); if(l&&l.tab===TAB) del(L); } };
    if(env.locks){ let got=false; const ask=x=>env.locks.request("babyQ_"+me(),x,async l=>{ if(l){ got=true; await run(); } });
      try{ await ask({ifAvailable:true}); if(!got){ const s=raw(L); if(!s||!held||held.s!==s) held={s,at:now()}; else if(now()-held.at>=OQ_STUCK){ held=null; await ask({steal:true}); } } return; }catch(e){ if(got) return; } }   // the sending tab was put to sleep by the phone: after 90 seconds without a sign of life its turn is over
    const l=read(); if(l&&l.tab!==TAB&&l.until>now()&&l.until<=now()+OQ_LEASE+1000) return;
    take(); await env.wait(120+Math.floor(env.random()*180)); const l2=read(); if(l2&&l2.tab!==TAB) return; await run(); }
  // sends the list, the oldest first. A refused change goes to "Not saved" and the next one follows; every other trouble stops here and keeps all
  function flush(){ return busy||(busy=go().finally(()=>{ busy=null; })); }
  async function go(){ if(!me()) return; load(); if(!all.length) return; const R={sent:0,bad:[],re:[],ask:[]}; let early=false;
    try{ await one(async mine=>{ for(;;){ load(); const o=all[0]; if(!o) break; if(young(o)){ early=true; break; } if(!mine()) break;
        sending=o.id; let x; try{ x=await attempt(o,false,mine); }finally{ sending=""; }
        if(x.r==="ok"){ drop(o); if(x.o){ took(x.o); if(o.re) known(x.o); } if(!x.gone) R.sent++; if(o.re||x.more) R.re.push(o); setState(""); }
        else if(x.r==="ask"){ setState(""); if(!has(o)) continue; const up=x.ask==="gone"&&newOf(o); if(up){ refuse(o,whyOf(up)); R.bad.push(o); } else { refuse(Object.assign({},o,{ask:x.ask})); R.ask.push(o); } }
        else if(x.r==="refused"){ setState(""); if(!has(o)) continue; if(oqQuiet(o)) drop(o); else { if(env.peek&&!o.re){ try{ o.was=oqMarks(await env.peek(o)); }catch(e){} if(!mine()) break; if(!has(o)) continue; } const up=newOf(o); refuse(o,up?whyOf(up):x.e); R.bad.push(o); } }
        else { if(x.r!=="net") setState(x.r,x.e); break; }
        load(); env.changed(); } }); }catch(e){ console.warn("list",e); }
    finally{ load(); env.changed(); if(early) env.soon(); env.onDone(R); } }
  // the person signed in again
  function resume(){ state=""; env.changed(); return flush(); }
  // ---------- "Not saved" ----------
  function forget(o){ badMem.delete(o.id); del(K("babyQx",o.by)+o.id); }
  function remove(id){ load(); const b=bad.find(x=>x.id===id); if(b) forget(b); load(); env.changed(); }
  // yes: the person saw what was saved later and wants his own. A new record that was refused goes before the later changes in it
  async function retry(id,yes){ load(); const b=bad.find(x=>x.id===id); if(!b) return false; const up=newOf(b); if(up) await retry(up.id); const o={id:newId(),by:b.by,tab:TAB,path:b.path,op:b.op,data:b.data,t:b.t,re:1,why:b.why,code:b.code,status:b.status,at:b.at}; ["lines","fill"].forEach(k=>{ if(b[k]) o[k]=b[k]; }); load(); const b1=bad.find(x=>x.id===id); if(!b1) return false; if(b1.was!==undefined) o.was=b1.was; if(yes) o.yes=1; const n=K("babyQe",o.by)+o.id, s=JSON.stringify(o);
    if(store(n,s)) forget(b); else { forget(b); if(!put(n,s)){ mem.set(o.id,o); env.onFull(); } }
    load(); env.changed(); await flush(); return !has(o); }
  // another tab changed the list
  function onStorage(ev){ const u=me(); if(!u) return; const k=ev.key, e=k&&k.indexOf(K("babyQe",u))===0, x=k&&k.indexOf(K("babyQx",u))===0; if(k&&!e&&!x&&k!==oldKey()) return;
    load(); env.changed(); if(waiting.length) env.soon(); let o=null; try{ o=x&&ev.newValue&&!ev.oldValue?JSON.parse(ev.newValue):e&&!ev.newValue&&ev.oldValue?JSON.parse(ev.oldValue):null; }catch(z){} if(o&&(x||o.re)) env.onElsewhere(o); }
  // ---------- reading: changes not sent yet lie over what the server or the stored copy says ----------
  const over=(o,d)=>o.op==="set"?oqCopy(o.data):o.op==="update"?Object.assign(d||{},oqCopy(oqData(o,d))):null;
  const onDoc=p=>all.filter(o=>o.path===p), onCol=p=>all.filter(o=>o.path.slice(0,o.path.lastIndexOf("/"))===p);
  // till: only what was entered before that one
  function pendDoc(p,c,till){ let ex=!!(c&&c.exists), d=c?oqCopy(c.data):null; onDoc(p).forEach(o=>{ if(till&&o.id>=till) return; d=over(o,d); ex=o.op!=="delete"; }); return {ex,d}; }
  function pendCol(p,list){ const m=new Map((list||[]).map(x=>[x.id,oqCopy(x.data)])); onCol(p).forEach(o=>{ const id=o.path.slice(p.length+1), d=over(o,m.get(id)); if(d) m.set(id,d); else m.delete(id); }); return [...m.entries()].map(([id,data])=>({id,data})); }
  return {load,write,flush,resume,remove,retry,onStorage,over,pendDoc,pendCol,onDoc,onCol,get all(){ return all; },get waiting(){ return waiting; },get length(){ return waiting.length; },get bad(){ return bad; },get state(){ return state; },get busy(){ return !!busy; },
    get unkept(){ return [...mem.values()].filter(o=>o.st!=="now").length+badMem.size; },
    // what a closed page would lose: also a save under way that found no room for its note
    get atRisk(){ return mem.size+badMem.size; }}; }
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{oqMake,oqQuiet,oqWhole,oqHash,oqAgain,oqMarks,oqMade,ugNow,ugOp,ugSums,ugBack,oqPaper,siteLate,oqMark,oqData,oqLines,oqTyped});
