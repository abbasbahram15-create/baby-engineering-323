/* Pure rules shared by several screens (3.2.2). No page, no storage in here: every rule has a unit test in tests/rules_core.test.js. */

if(typeof module==="object"&&module&&module.exports) module.exports={};

/* ---- numbers, dates and axis labels (lines 17, 54, 70) ---- */
// a number as text: 273,152,287 and 194.7 on every phone and in every app language (the device's own language is never asked)
// one formatter per shape, made once: making a new one for every number took more than 90 % of the time of a screen in a large project
const nfMade=new Map();
function nf(n,min,max){ const k=min+"|"+max; let f=nfMade.get(k); if(!f) nfMade.set(k,f=new Intl.NumberFormat("en-US",{minimumFractionDigits:min,maximumFractionDigits:max})); return f.format((+n)||0); }
// decimals of an exchange rate: from 100 up only those a person entered (the market quotes 100 dollars: 1,327.5), a worked-out rate stays short
function rateDec(v){ v=Math.abs(+v||0); const c=v*100; return v>=100?(Math.abs(c-Math.round(c))<1e-4?2:0):v>=10?2:4; }
// the record with this id in a list that changes (get gives the list of the moment). The place it was found at is remembered and the record standing there decides; stands another one there, the list is searched again
function finder(get){ let list=null, n=-1, at=new Map(); return id=>{ if(id==null) return undefined; const l=get(); if(l!==list||l.length!==n){ list=l; n=l.length; at=new Map(); for(let i=n-1;i>=0;i--) at.set(l[i].id,i); }
  const i=at.get(id); if(i!==undefined&&l[i]&&l[i].id===id) return l[i]; const j=l.findIndex(x=>x.id===id); if(j<0) return undefined; at.set(id,j); return l[j]; }; }
// the Arabic-numerals switch works on finished text written by nf; latinDigits is the way back, for papers, Excel files and WhatsApp messages. The places {0}, {1} of a dictionary text stay as they are: their value is filled in later
function toArDigits(s){ return s.replace(/(\d)[.](?=\d)/g,"$1٫").replace(/(\d),(?=\d)/g,"$1٬").replace(/\{\d\}|\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]||d); }
function latinDigits(s){ return String(s==null?"":s).replace(/[\u0660-\u0669\u06F0-\u06F9]/g,d=>d.charCodeAt(0)&15).replace(/\u066C/g,",").replace(/\u066B/g,"."); }

// a Kurdish date in numbers only, day first, by the phone's own clock: 3/12/2026 · 3/12 · 3/12 07:01 · 12/26 (month and year) · 07:01. o = the options of toLocaleString; a shape it does not know gives the full date
function ckbDate(d,o){ if(isNaN(d)) return ""; o=o||{}; const two=n=>String(n).padStart(2,"0"), D=d.getDate(), M=d.getMonth()+1, Y=d.getFullYear();
  const t=o.hour?two(d.getHours())+":"+two(d.getMinutes()):"";
  const day=o.day&&(o.month||o.weekday)?D+"/"+M+(o.year?"/"+Y:""):o.month&&o.year?M+"/"+(o.year==="2-digit"?two(Y%100):Y):t&&!o.day&&!o.month&&!o.year&&!o.weekday?"":D+"/"+M+"/"+Y;
  return [day,t].filter(Boolean).join(" "); }

// which labels of an axis have room: starts and widths in the same unit, starts rising. The first gives way to the second; a later one gives way to the one before it.
function roomyLabels(at,w){ const out=[]; let end=-Infinity;
  at.forEach((a,i)=>{ if(a<end||(i===0&&at.length>1&&a+w[0]>at[1])) return; out.push(i); end=a+w[i]; }); return out; }
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{nf,rateDec,finder,toArDigits,latinDigits,ckbDate,roomyLabels});

/* ---- how far is the work (SI-4) ---- */
// rows: w = value of the work with its repeats, n = how many times it is built, pct = reported %. Nothing priced yet: every copy counts the same.
function progShare(rows){ const sh=k=>{ let t=0,d=0; rows.forEach(r=>{ const x=k(r); t+=x; d+=x*r.pct; }); return t>0?d/t:null; };
  const p=sh(r=>+r.w||0); return p!=null?p:sh(r=>+r.n||1)||0; }
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{progShare});

/* ---- the tender paper (lines 10, 24) ---- */
// one printed line: net quantity (two decimals, three when it holds a third) x one all-in rate per currency = the amount. e = a line of aggregateByTrade; k = the mark-up factor; dec = decimals of each currency
function tenderLine(e,k,dec){ const rd=(x,d)=>Math.round(+((+x||0)*10**d).toPrecision(13))/10**d||0; const q3=rd(e.tq,3), q=rd(q3,2), qty=Math.abs(q3-q)<1e-9?q:q3, rate={IQD:0,USD:0}, amt={};
  rate[e.rc]+=(+e.rateN||0)*(1+(+e.wp||0)/100)*k; rate[e.lc]+=(+e.labN||0)*k;
  for(const c in rate){ rate[c]=rd(rate[c],dec[c]); amt[c]=rd(qty*rate[c],dec[c]); } return {e,qty,dq:qty===q?2:3,rate,amt}; }
// the whole paper: every trade is the sum of its printed lines; rounding = what is left to the tender price (total) the app shows
function tenderSums(trades,k,dec,total){ const rd=(x,d)=>Math.round(+((+x||0)*10**d).toPrecision(13))/10**d||0, add=(a,b)=>({IQD:rd(a.IQD+b.IQD,dec.IQD),USD:rd(a.USD+b.USD,dec.USD)}); let sum={IQD:0,USD:0};
  const out=trades.map(t=>{ const lines=t.lines.map(e=>tenderLine(e,k,dec)), amt=lines.reduce((a,l)=>add(a,l.amt),{IQD:0,USD:0}); sum=add(sum,amt); return {trade:t.trade,lines,amt}; });
  return {trades:out,rounding:{IQD:rd((+total.IQD).toFixed(dec.IQD)-sum.IQD,dec.IQD),USD:rd((+total.USD).toFixed(dec.USD)-sum.USD,dec.USD)}}; }
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{tenderLine,tenderSums});

/* ---- daily reports: the site's day, which report counts, how long the sender may change it (SI-6) ---- */
const REP_C0=Date.parse("2026-11-01T00:00:00Z"), REP_OFF=6e5, REP_FAR=12*36e5, REP_FIX=3*864e5;   // older than any site report · minutes a clock may be off · hours after which a time that has not come is a wrong clock (less may be the reader's own clock: a wrong time zone, morning for evening) · 3 days
// the day in Iraq (UTC+3, no summer time), whatever the phone's time zone is set to
function siteDay(ts){ return new Date((+ts||0)+3*36e5).toISOString().slice(0,10); }
// clk = when an office screen first saw a report whose sending time lay far in the future: the clock of that phone was ahead; 0 = a person in the office said its time is right
const repClk=r=>r.clk>=REP_C0?r.clk:0;
function repBad(r,now){ return !!repClk(r)||(r.createdAt||0)>now+REP_FAR; }
function repTime(r,now){ return Math.min(r.createdAt||0,repClk(r)||now,now); }
// the day a report counts on: the typed one, never later than the day it was sent
function repDay(r,now){ const cap=siteDay((r.createdAt||0)<REP_C0?now:repTime(r,now)), d=String(r.date||""); return /^\d{4}-\d\d-\d\d$/.test(d)&&d<cap?d:cap; }
// a report with a wrong clock stands behind every report with a good one; then the day, then the moment of sending
const repKey=(r,now)=>[repBad(r,now)?0:1,repDay(r,now),repTime(r,now),r.createdAt||0];
function repCmp(a,b){ for(let i=0;i<4;i++) if(a[i]!==b[i]) return a[i]<b[i]?-1:1; return 0; }
// the reports that count, oldest first: the last one with a % for a place and trade is the progress there
function repOrder(list,now){ return list.filter(r=>r.status!=="rejected").map(r=>({r,k:repKey(r,now)})).sort((a,b)=>repCmp(a.k,b.k)).map(x=>x.r); }
// "Expand repeats" made real floors, apartments and rooms out of one that stood for several: each copy remembers cp=[id of the original, when].
// A report written before that was the average of all of them, so it goes on counting for every copy: progress the same, quantities and costs in equal shares
function placeCopies(src){ const m=new Map(); [["fg","floors"],["ug","units"],["r","rooms"]].forEach(([t,c])=>(src[c]||[]).forEach(x=>{ if(!Array.isArray(x.cp)) return; const k=t+":"+x.cp[0], L=m.get(k)||[]; L.push([t+":"+x.id,+x.cp[1]||0]); m.set(k,L); })); return m; }
function standsFor(loc,at,C){ const L=[loc]; if(C.size) for(let i=0;i<L.length;i++) (C.get(L[i])||[]).forEach(c=>{ if((at||0)<c[1]&&L.indexOf(c[0])<0) L.push(c[0]); }); return L; }
// the newest report that stands before d in the eyes of the progress (same place, one of these trades), or null; C = placeCopies
function repOver(list,d,now,trades,C){ let k=repKey(d,now), o=null;
  list.forEach(r=>{ if((C?standsFor(r.loc,repTime(r,now),C).indexOf(d.loc)<0:r.loc!==d.loc)||r.status==="rejected"||(r.id&&r.id===d.id)||!(r.progress||[]).some(p=>!trades||trades.indexOf(p.trade)>=0)) return; const q=repKey(r,now); if(repCmp(q,k)>0){ o=r; k=q; } });
  return o; }
function repFixable(r,now){ return r.status!=="rejected"&&now-repTime(r,now)<=REP_FIX; }
// how late it is at least: the newest time that a second phone confirms (one phone's own clock proves nothing)
function repNewest(list){ const L=list.filter(r=>!repClk(r)); return repSure(L,0)||L.map(r=>r.createdAt||0).sort((a,b)=>b-a)[1]||0; }
// the same for reading and sending, stricter: only what two of them agree on, two senders or one and the project (at = when it was last saved)
function repSure(list,at){ const by={}; list.forEach(r=>{ if(!repClk(r)) by[r.uid]=Math.max(by[r.uid]||0,r.createdAt||0); }); return Object.values(by).concat(at||[]).sort((a,b)=>b-a)[1]||0; }
// the sending time of a new report: never before the reports its sender could see, also when the clock of his phone is behind
function repStamp(list,now,sure){ let t=Math.max(now,sure||0); const top=t+REP_FAR; list.forEach(r=>{ if(r.status!=="rejected"&&!repClk(r)&&r.createdAt>=t&&r.createdAt<=top) t=r.createdAt+1; }); return t; }
// r lies in the future for this reader: is his own clock behind? Yes when the project or another sender is later too
function repBehind(list,r,now,at){ return Math.max(at||0,...list.map(x=>x.uid!==r.uid&&!repClk(x)&&x.createdAt||0))>now+REP_OFF; }
// the reports an office screen must mark; none while its own clock is the doubtful one. known = the newest time in the project
function repMark(list,now,known){ if(now<REP_C0||now<(known||0)||now<repNewest(list)) return []; return list.filter(r=>r.clk!==0&&!repClk(r)&&repBad(r,now)); }
// why a date cannot be sent: "future", "clock" (this phone's clock is wrong) or ""
function repDateErr(date,now,known){ if(now<REP_C0) return "clock"; if(/^\d{4}-\d\d-\d\d$/.test(date)&&date<=siteDay(now)) return ""; return (known||0)>now+REP_OFF?"clock":"future"; }
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{siteDay,repTime,repBad,repDay,repOrder,repOver,repFixable,repDateErr,repNewest,repMark,repSure,repStamp,repBehind,placeCopies,standsFor});

/* ---- Home and the cash book (lines 20, 30, 26) ---- */
// an amount rounded to exactly what the screen shows (dinar whole, dollar cents): figures that are added up must be the figures a person reads
function rCur(v,dec){ v=+v||0; const r=+(Math.round(+(Math.abs(v)+"e"+dec))+"e-"+dec)||0; return v<0&&r?-r:r; }
// 1 from = ? to, by a project's own rate (pair [A,B], 1 B = fx A); null when the two are not this project's pair
function ownRate(pair,fx,from,to){ if(!(fx>0)) return null; return from===pair[1]&&to===pair[0]?fx:from===pair[0]&&to===pair[1]?1/fx:null; }
// what Home may show of one project to a person with these permissions; perms null = they could not be read, so nothing
function homeCan(perms,what){ const s=new Set(perms||[]);
  return what==="recv"||what==="spent"||what==="bal"?s.has("cash"):what==="contract"||what==="unpaid"?s.has("certs"):what==="price"?s.has("prices"):what==="guar"?s.has("prices")&&(s.has("certs")||s.has("cash")):false; }
// late = more than 15 points behind plan: the one rule for trade rows, the bell, Home and the schedule's header
function isLate(done,plan){ return plan-done>15; }
// the header of the schedule: the worst of its parts. t = dictionary text, {0} = number of late trades
function schedState(done,plan,lateTrades){ return isLate(done,plan)?{cls:"bad",t:"Late"}:lateTrades>0?{cls:"warn",t:lateTrades===1?"1 trade late":"{0} trades late"}:{cls:"ok",t:done-plan>=5?"Ahead of plan":"On plan"}; }
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{rCur,ownRate,homeCan,isLate,schedState});

/* ---------- the answers to a save (line 6 and the online version) ----------
   net      no signal or a busy server: the change stays on the device and is tried again
   signin   the sign-in has run out: nobody refused the change
   other    another person is signed in in this browser
   refused  the server answered "no" (a blocked account answers the same: the online version then asks for the person's own profile)
   The status counts before the words: "permission denied" is a refusal with 403 and a sign-in that is gone with 401.
   The full app gets no status; there the words decide. */
function saveErr(e,online){
  if(online===undefined) online=typeof navigator==="undefined"||navigator.onLine!==false;
  const o=e&&typeof e==="object"?e:{}, st=o.status===0||o.status>=400?+o.status:null, t=[o.name,o.code,o.message||(e===o?"":e)].join(" ");
  if(st===0||st===408||st===429||st>=500) return "net";
  if(/documents_path_owner|owner_mismatch/i.test(t)) return "other";
  if(st===401||/PGRST30[1-3]|jwt expired|unauthenticated|not signed in|session expired|auth session missing/i.test(t)) return "signin";
  if(st||/permission|denied|not_granted|forbidden|unauthori|invalid|too large|quota/i.test(t)) return "refused";
  return !online||/network|fetch|offline|timeout|timed out|unavailable|failed to|load failed|abort|cancel|connection|disconnect|ECONN|\b50[234]\b/i.test(t)?"net":"refused";
}
// a refused change, for the sentence the person reads: "permission", "content" (not accepted or too large) or "other"
function refusedWhy(e){ const o=e&&typeof e==="object"?e:{}, t=(o.code||"")+" "+(o.message||e);
  if(o.status===403||/permission|denied|not_granted|forbidden|unauthori|row-level security|42501/i.test(t)) return "permission";
  return o.status===400||o.status===413||/invalid|too large|too long|quota|exceed|maximum/i.test(t)?"content":"other"; }
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{saveErr,refusedWhy});

/* ---- the type of a room from its name (line 16) ----
   roomTypeOf(name) gives a key of ROOM_TYPES. A wrong type is worse than no type: it fills a room with the wrong items.
   1 fold the name, 2 drop a Turkish "-li / -lu" or Kurdish "-دار" word ("with ..."), 3 if the name holds a joining word try the part before it,
   4 pair rows, 5 ordered rows, first hit wins. The table of names is in tests/rules_rooms.test.js. */
const roomTypeOf=(()=>{
const fold=s=>String(s==null?'':s)
  .replace(/[\u064B-\u0652\u0640\u200C\u200D\u0670]/g,'')   // small marks, lengthening line, hidden joiners
  .replace(/[İIı]/g,'i').toLowerCase()
  .replace(/ş/g,'s').replace(/ç/g,'c').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o')
  .replace(/[يىێ]/g,'ی').replace(/ك/g,'ک').replace(/[ةە]/g,'ه').replace(/[أإآ]/g,'ا')
  .replace(/ۆ/g,'و').replace(/ڵ/g,'ل').replace(/ڕ/g,'ر')
  .replace(/ھ/g,'ه').replace(/ؤ/g,'و').replace(/و{2,}/g,'و')   // the other Kurdish h; hamza on waw; one waw for two
  .replace(/\s+/g,' ').trim();
// Word lists as people write them; they are folded here, so one spelling per word is enough.
//  la    Latin-letter words: must begin a word          ar / ku   Arabic / Kurdish words: read anywhere in the name
//  start Arabic-script words that must begin a word (the article ال may stand before them)
//  not   the row gives no type when the name also holds one of these
const W={
 bathroom:{la:["bath","wc","w\\.c","w/c","water closet","toilet","toilte","shower","wash ?room","restroom","lav","powder","en[- ]?suite","banyo","tuvalet","duş\\b","lavabo"],
           ar:["حمام(?!(?:ات)? ?(?:ال)?سباح)","مرحاض","مراحيض","تواليت","دور(?:ة|ات) (?:ال)?مياه","مغاسل","مغسلة","صحيات","مرافق(?![يوة])","مجموعة (?:ال)?صحية","مجاميع (?:ال)?صحية","وحدة (?:ال)?صحية","ميضأة","وضوء"],
           start:["دوش"],
           ku:["حەمام","گەرماو","تەوالێت","ئاودەست","دەستشۆر","سەرئاو","مەرافق"]},
 kitchen:{la:["kitch","kichen","ketchen","kit\\b","pantry","cook(?!['’]?s? ?room)","mutfa[kg]","kiler","çay ocağı"],ar:["مطبخ","مطابخ"],ku:["چێشت ?خانە","مەتبەخ","موتبەخ","ئاشپەزخانە"]},
 stair:{la:["stair","stiar","merdiven"],start:["درج","سلم(?=$|[\\s)\\-/0-9٠-٩])","سلالم","ادراج"],ku:["پەیژە","پلیکانە","پلەکان","پێپلکە","قادرمە","قاڵدرمە","دەرەجە"]},
 balcony:{la:["balc","belcon","terrace","terace","veranda","porch","balkon","teras"],ar:["بلكون","بالكون","تراس","تيراس","طارمة"],start:["شرفة","شرفات"],ku:["باڵکۆن","بەلەکۆن","بەلکۆن","هەیوان","تەراس","تێراس"]},
 corridor:{la:["corr","corid","lobby","loby","passage","entr","enter[ae]nce","foyer","hallway","vestibule","koridor","antre\\b","giriş","rüzgarlık","hol(?:ü)?\\b"],
           ar:["ممر(?!ض)","مدخل","لوبي","كليدور","موزع"],
           start:["داڵان"],                                   // داڵان stands inside منداڵان (children)
           ku:["ڕاڕەو","چوونە ?ژوور","کۆریدۆر","ڕێڕەو","مەمەڕ","لۆبی","مەدخەل"]},
 store:{la:["stor(?!e?y)","stock","laund","loundry","util","closet","wic\\b","w\\.i\\.c","depo\\b","depolama","sandık odası","kömürlük","çamaşır"],
        ar:["مخزن","مخازن","خزن","خزين","مستودع","كيلر","غسيل(?! ?(?:ال)?(?:كلى|سيارات))","غسالة"],ku:["کۆگا","عەمبار","ئەمبار","جلشۆر","جلشتن","مەخزەن"]},
 living:{la:["liv","leaving ?room","setting ?room","lounge","recep","recip","resepsiyon","sitting","majlis","majles","diwan","oturma","yaşam","tv\\b","misafir oda"],
         ar:["معيشة","استقبال","جلوس","مجلس(?! ?(?:ال)?ادار)","ديوخانة","مضيف","كعدة","غرفة (?:ال)?عائلة"],start:["ديوان"],
         ku:["دانیشتن","دیوەخان","دیواخان","میوانخانە","پێشوازی","ژوو?ری خێزان"]},
 dining:{la:["dining","dinning","daining","diner","dinner","yemek"],ar:["طعام","سفرة","غرفة (?:ال)?اكل"],ku:["خواردن(?!ەوە)","ژوو?ری نان"],not:["تحضير","اعداد","ئامادەکردن"]},
 hall:{la:["salon","saloon","hall\\b","family(?! ?bed)"],ar:["صالة","صالون"],ku:["ساڵۆن"],start:["هول"]},   // هول also stands for هۆڵ / هۆل once folded
 office:{la:["office","ofice","study","work(?:room|space|stations?)?\\b","library","manager","admin","ofis","çalışma","büro","müdür","kütüphane"],
         ar:["مكتب","مكاتب","مكتبة","مدير","ادارة","محاسب","سكرتارية"],start:["دراسة"],not:["مجلس (?:ال)?ادار","قاعة"],
         ku:["نووسینگە","ئۆفیس","ژوو?ری کار(?:کردن)?(?=$|[\\s0-9٠-٩)])","ژوو?ری کارگێڕی","ژوو?ری خوێندن(?!گ)","کتێبخانە","فەرمانگە","بەڕێوەبەر"]},
 bedroom:{la:["bed","badroom","master(?! ?(?:control|plan|switch|panel|meter))","mbr\\b","nursery(?! ?(?:class|school))","kid(?:s|['’]s)?(?: ?room| ?\\d|$)","child(?:ren)?(?:['’]?s)?(?: ?room| ?\\d|$)","bab(?:y|ies)(?:['’]?s)?(?: ?room| ?\\d|$)","maid","servant","yatak","y\\. ?odas","çocuk odası","bebek","ebeveyn odası","genç odası","hizmetçi"],
          ar:["نوم","منام","غرفة? ?(?:ال)?أطفال","^(?:ال)?أطفال ?[0-9٠-٩]*$","ماستر","خادمة","خدامة","شغالة","غرفة? ?(?:ال)?(?:اولاد|بنات|والدين|خدم|عرسان)"],
          ku:["نوستن","ژوو?ری خەو","خەوتن","ژوو?ری منداڵ","^منداڵ(?:ان)? ?[0-9٠-٩]*$","ژوو?ری مناڵ","ماستەر","کارەکەر","ژوو?ری (?:کچان|کوڕان|خزمەتکار)"]},
 guest:{la:["guest","misafir"],ar:["ضيوف","ضيف","خطار"],ku:["میوان"],not:["parking","car ?park","garage","otopark","garaj","كراج","موقف","پارک"]}
};
// a hall for one of these uses is no living room: the hall row gives no type
const STOP={la:["meeting","conference","prayer","gym","sport","wedding","event","exhibition","lecture","multi","banquet","assembly","exam","fitness","games","function","party","lift","elevator","waiting","operati","theat","cinema","billiard","ball","dance","mosque","church","class","training","seminar","town","city","municipal","beauty","hair","barber",
                "spor","toplantı","düğün","konferans","sergi","çok amaçlı","nikah","oyun","namaz","ibadet","sinema","bekleme","tören","bilardo","ameliyat","güzellik","kuaför","antrenman"],
            ar:["رياض","عرض","اجتماع","مؤتمر","أفراح","مناسبات","محاضر","صلاة","مصلى","عمليات","ولادة","طوارئ","امتحان","احتفالات","اعراس","العاب","متعددة","انتظار","بلياردو","لياقة","حديد","سينما","مطعم","حلاقة","تجميل"],
            ku:["کۆبوونەوە","وەرزش","ئاهەنگ","کۆنفرانس","پێشانگا","پێشانگە","نوێژ","بۆنە","شایی","تاقیکردنەوە","نەشتەرگەری","لەشجوانی","سیمینار","چاوەڕوانی","یاری","سینەما","مزگەوت","ئارایشت","سەرتاش"]};
// Joining words. After a WITH word the part behind is never read ("Room with bathroom" is a room, not a bathroom).
const WITH=["with","w/","w","ile","مع","ذات","فيها","بها","لەگەڵ","لە گەڵ","بە","خاوەن"];
const AND=["and","ve","و"];                                // and the signs + & / , ، ( and a dash with spaces
// a first part that is a room or a unit of its own: when it gives no type, the name gets no type
const UNIT={la:["room","oda","shop","dükkan","suite","unit","apartment","flat","daire"],ar:["غرفة","محل","شقة"],ku:["ژوور","دوکان","شوقە"]};
const LB="(?:^|[^a-z0-9])";                               // a Latin word must begin a word
const AB="(?:^|[\\s(\\-/])(?:ال)?";                       // "must begin a word" for Arabic / Kurdish words that need it
const plain=x=>/^[\p{L} ]+$/u.test(x);
// Kurdish ە is often typed on an Arabic keyboard as ه followed by a space: allow that space inside plain Kurdish words
const kuFold=x=>plain(x)?fold(x).replace(/ه(?=\S)/g,'ه ?'):fold(x);
const laRe=a=>new RegExp(LB+"(?:"+a.map(fold).join("|")+")");
const anyRe=a=>new RegExp(a.join("|"));
const mk=w=>{ const parts=[]; if(w.la&&w.la.length) parts.push(laRe(w.la));
  const any=[...(w.ar||[]).map(fold),...(w.ku||[]).map(kuFold)]; if(any.length) parts.push(anyRe(any));
  if(w.start) parts.push(new RegExp(AB+"(?:"+w.start.map(fold).join("|")+")"));
  const no=w.not?new RegExp(w.not.map(fold).join("|")):null;
  return n=>parts.some(r=>r.test(n))&&!(no&&no.test(n)); };
const T={}; for(const k in W) T[k]=mk(W[k]);
const stopT=(()=>{ const a=laRe(STOP.la), b=anyRe([...STOP.ar,...STOP.ku].map(fold)); return n=>a.test(n)||b.test(n); })();
const unitT=mk(UNIT);
// the name itself says bedroom: that wins over the office words (Manager bedroom, Study bedroom, غرفة نوم المدير)
const bedT=mk({la:["bed ?room","badroom","yatak oda"],ar:["غرفة? ?(?:ال)?نوم"],ku:["ژوو?ری نوستن","ژوو?ری خەو"]});
// every listed Arabic-script word, for و and ب written joined to the next word (غرفة نوم وحمام, غرفة نوم بحمام)
const ALLAR=[]; for(const k in W){ for(const x of [...(W[k].ar||[]).map(fold),...(W[k].ku||[]).map(kuFold),...(W[k].start||[]).map(fold)]) if(x.indexOf("^")<0) ALLAR.push(x); }
const WITHRE=new RegExp("^\\sو?(?:"+WITH.map(fold).join("|")+")\\s$|^\\sبه?$");
const JRE=new RegExp("\\sو?(?:"+[...WITH,...AND].map(fold).join("|")+")\\s|\\s*[+&/]\\s*|\\s-\\s|[,،]\\s*|\\s*\\(|\\sو(?=(?:ال)?(?:"+ALLAR.join("|")+"))|\\sبه?(?=(?:ال)?(?:"+ALLAR.join("|")+"))");
// Kurdish "-دار" = "with": ژووری نوستنی حەمامدار is a bedroom
const DAR=new RegExp("(^|\\s)(?:"+ALLAR.join("|")+")دار(?=\\s|$)","g");
// "ensuite" tells that a room has its own bathroom, or is that bathroom itself ("Ensuite", "Ensuite of bedroom 2")
const ENS=/(?:^|[^a-z0-9])ensuite(?=[^a-z0-9]|$)(?! (?:of|to|for) )/, AROOM=/(?:^|[^a-z0-9])(?:room|oda)/;
function detect(n){
  if(ENS.test(n)){ const rest=n.replace(ENS," ").replace(/\s+/g," ").trim(), t=rest?detect(rest):"other"; return t==="bedroom"||AROOM.test(rest)?t:"bathroom"; }
  if(T.store(n)&&(T.stair(n)||T.kitchen(n))) return "store";   // a store under the stairs; the kitchen's store
  if(T.balcony(n)&&T.kitchen(n)) return "balcony";    // the kitchen's balcony
  for(const k of ["bathroom","kitchen","stair","balcony","corridor","store","living","dining"]) if(T[k](n)) return k;
  if(T.hall(n)&&!stopT(n)) return "living";
  if(bedT(n)) return "bedroom";
  for(const k of ["office","bedroom"]) if(T[k](n)) return k;
  if(T.guest(n)) return "living";                     // where guests sit (the owner's answer)
  return "other";
}
function typeOfFolded(n){
  // Turkish "-li / -lu" = "with": "Banyolu yatak odası" is a bedroom; the word is dropped before reading
  // (only a word whose stem is itself a listed room word is dropped, so "çok amaçlı" stays)
  const s=n.replace(/(^|\s)([a-z]{3,})l[iu](?=\s|$)/g,(all,sp,stem)=>detect(stem)!=="other"?" ":all).replace(DAR," ").replace(/\s+/g,' ').trim();
  if(s&&s!==n) return typeOfFolded(s);
  const m=JRE.exec(n);
  if(m&&m.index>0){ const first=n.slice(0,m.index), a=detect(first); if(a!=="other") return a;
    if(WITHRE.test(m[0])||unitT(first)) return "other"; }
  if(!m){ const i=n.indexOf("-"); if(i>0){ const a=detect(n.slice(0,i)), b=detect(n.slice(i+1)); if(a!=="other"&&b!=="other") return a; } }
  return detect(n);
}
const seen=new Map();                                     // the rooms table asks for the same names at every drawing
return name=>{ const raw=String(name==null?"":name); let t=seen.get(raw);
  // Kurdish نۆم / نهۆم (storey) must not be read as the Arabic نوم (sleep) once folded
  if(t==null){ const n=fold(raw.replace(/نۆم/g,"نۆ§م")).replace(/\ben[- ]suite\b/g,"ensuite"); t=n?typeOfFolded(n):"other"; if(seen.size>2000) seen.clear(); seen.set(raw,t); }
  return t; };
})();
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{roomTypeOf});

/* ---- wages: unpaid days and advances (lines 12, OF-10, OF-11) ---- */
// the Saturday that starts the pay week of a day
function payWeek(date){ const t=Date.parse(date+"T00:00:00Z"); return new Date(t-((new Date(t).getUTCDay()+1)%7)*864e5).toISOString().slice(0,10); }
// one walk over all marks and payments: worker id -> {days, marked, pays, imp by week, last: his last marked week}. Imported payments carry no days, so their week is never compared
function wageBooks(att,pays){ const B={}, of=id=>B[id]||(B[id]={days:{},marked:{},pays:{},imp:{},last:""}), V={p:1,h:0.5};
  for(const date in att||{}){ if(!/^\d{4}-\d\d-\d\d$/.test(date)) continue; const wk=payWeek(date), d=att[date]; for(const k in d){ if(k.slice(0,2)!=="m_"||!d[k]) continue; const b=of(k.slice(2)); b.days[wk]=(b.days[wk]||0)+(V[d[k]]||0); b.marked[wk]=true; if(wk>b.last) b.last=wk; } }
  (pays||[]).forEach(x=>{ const b=of(x.workerId); (b.pays[x.from]=b.pays[x.from]||[]).push(x); if(x.imported&&x.from) b.imp[payWeek(x.from)]=true; });
  return B; }
const NO_WAGES={days:{},marked:{},pays:{},imp:{},last:""};
// days of attendance less days paid in one week: above 0 not paid yet, below 0 paid too much. b.shut = {week: days} that were closed with his account: they are finished, only what was marked on top of them is open
function weekGap(b,week){ if(b.imp[week]) return 0; const r=v=>Math.round(v*100)/100, g=r((b.days[week]||0)-(b.pays[week]||[]).reduce((s,x)=>s+(+x.days||0),0)); return g>0&&b.shut?Math.max(0,r(g-(+b.shut[week]||0))):g; }
// all weeks with days that are not paid yet, oldest first
function openWeeks(b){ return Object.keys(b.days).sort().map(from=>({from,days:weekGap(b,from)})).filter(o=>o.days>0); }
// what closing his account finishes: all days without a payment, by week
function shutWeeks(b){ const o={}; openWeeks(Object.assign({},b,{shut:null})).forEach(x=>{ o[x.from]=x.days; }); return o; }
// what is left of his advances in the currency of his wage (to; dec = its decimals): entries {amount,cur,fx,k: 1 given, -1 deducted or paid back}. settle = mrSettle.
// An entry without a rate is not counted (no); a rest below the smallest unit is 0
function advanceRest(list,to,dec,settle){ let v=0; const no=[], conv=[]; (list||[]).forEach(e=>{ const s=settle(e.amount,e.cur,to,e.fx); if(!s.ok){ if(+e.amount) no.push(e); return; } if(e.cur!==to&&+e.amount) conv.push(Object.assign({amt:s.amount},e)); v+=e.k*s.amount; });
  return {bal:v<Math.pow(10,-dec)-1e-6?0:rCur(v,dec),no,conv}; }
// a worker who left stays on the payroll of a week in which he worked or was paid, and, while something is open, from his last week on
function leftOnPayroll(b,week,settled,last){ return !!(b.marked[week]||b.pays[week])||(!settled&&week>=(b.last||last||"")); }
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{payWeek,wageBooks,NO_WAGES,weekGap,openWeeks,shutWeeks,advanceRest,leftOnPayroll});

/* ---- concrete (SI-1): the bill knows one volume. Ready-mix or mixed on site is chosen by the engineer for every job he asks for and by the office for the rest; until the office has chosen, the rest is ONE open line with its volume ---- */
const CONC_ASK=" · ready-mix or mixed on site?", CONC_RM="Ready-mix alternative ", CONC_AGG=["Fine sand","Coarse gravel 20 mm"];   // stored names: they stay, purchases and reports of older versions are kept under them
const concName=g=>("Concrete "+(g||"")).trim()+CONC_ASK;
// the grade of an open line ("" = no grade); null for every other material
function concOpen(m){ const s=String(m||""); return s.startsWith("Concrete")&&s.endsWith(CONC_ASK)?s.slice(8,-CONC_ASK.length).trim():null; }
// what a stored material name says: {g, way}. Sand and gravel carry no grade, so they say nothing
function concOf(m){ const s=String(m||""), c=/^Cement \(([\d.]+) kg bag\) for (.+)$/.exec(s); if(s.startsWith(CONC_RM.trim())) return {g:s.slice(CONC_RM.length).trim(),way:"ready"}; return c?{g:c[2]==="concrete"?"":c[2],way:"site",bag:+c[1]}:null; }
// k = {bag: kg in a bag, kg: cement kg/m³, sand, gravel: m³ per m³}
function concLines(way,g,vol,k){ if(way==="ready") return [[CONC_RM+(g||""),"m3",vol]]; if(way!=="site") return [[concName(g),"m3",vol]];
  return [["Cement ("+k.bag+" kg bag) for "+(g||"concrete"),"bag",vol*k.kg/k.bag],[CONC_AGG[0],"m3",vol*k.sand],[CONC_AGG[1],"m3",vol*k.gravel]]; }
function concFill(lines,way,kOf){ return [].concat(...lines.map(b=>{ const g=concOpen(b[0]); return g==null?[b]:concLines(way,g,b[2],kOf(g)); })); }
// the volumes asked for in live requests: [{loc,trade,g,way,vol}]. A request made before 3.2.2 counts once per grade (the bigger of ready-mix and cement); when it holds both, nobody knows the way
function concAsks(moves,kOf){ const G=new Map(), out=[]; (moves||[]).forEach(m=>{ if(m.type!=="req") return; const id=m.grp||m.id, l=G.get(id)||[]; l.push(m); G.set(id,l); });
  G.forEach(L=>{ const live=L.filter(m=>m.status!=="cancelled"&&m.appr!=="rejected"); if(!live.length) return; const job=live[0].job||{}, base={loc:live[0].loc||"",at:live[0].createdAt||0,trade:job.trade||""};
    if(job.conc) return job.conc.forEach(c=>{ const main=live.find(m=>{ const o=concOf(m.mat); return !!o&&o.g===(c.g||"")&&o.way===c.way; });
      const f=main?+main.qty/(+c.q||+main.qty0||+main.qty||1):c.way==="site"&&live.some(m=>CONC_AGG.includes(m.mat))?1:0; if(f>0&&+c.vol>0) out.push(Object.assign({g:c.g||"",way:c.way,vol:c.vol*f},base)); });
    const by={}; live.forEach(m=>{ const o=concOf(m.mat); if(!o) return; const e=by[o.g]=by[o.g]||{ready:0,site:0}; e[o.way]+=o.way==="ready"?+m.qty||0:(+m.qty||0)*o.bag/kOf(o.g).kg; });
    Object.keys(by).forEach(g=>{ const e=by[g], vol=Math.max(e.ready,e.site); if(vol>0) out.push(Object.assign({g,way:e.ready&&e.site?"":e.ready?"ready":"site",vol},base)); }); });
  return out; }
// the grades one request asks for in both ways (3.2.1 did that to everybody)
function concTwice(lines){ const w={}; lines.forEach(l=>{ const o=concOf(l.mat); if(o) (w[o.g]=w[o.g]||new Set()).add(o.way); }); return Object.keys(w).filter(g=>w[g].size>1); }
// rows = the needs [{loc,trade,g,vol}]; each comes back with ready, site, both (asked for, way not known) and left (not asked for). More than the need is never counted; a request for a wider place, or for one that "Expand repeats" has made several of since (a.locs), is spread over what is still open in it
function concShare(rows,asks,inside){ const out=rows.map(r=>Object.assign({},r,{ready:0,site:0,both:0,left:r.vol}));
  (asks||[]).map(a=>({a,R:out.filter(r=>r.g===a.g&&(!a.trade||a.trade===r.trade)&&(!a.loc||(a.locs||[a.loc]).some(l=>inside(r.loc,l))))})).sort((x,y)=>x.R.length-y.R.length).forEach(({a,R})=>{
    const room=R.reduce((s,r)=>s+r.left,0); if(!(room>1e-9)) return; const f=Math.min(1,a.vol/room); R.forEach(r=>{ const v=r.left*f; r.left-=v; r[a.way||"both"]+=v; }); });
  out.forEach(r=>{ const w=["ready","site","both"].sort((a,b)=>r[b]-r[a])[0]; if(r[w]>0&&r.left<0.0051){ r[w]+=r.left; r.left=0; } });   // the volume box is rounded to 0.01
  return out; }
function concRowLines(r,way,kOf){ const v={ready:r.ready,site:r.site,open:0}; v[way||"open"]+=r.left+r.both; return [].concat(...["ready","site","open"].map(w=>v[w]>1e-9?concLines(w==="open"?"":w,r.g,v[w],kOf(r.g)):[])); }
// the price-free site copy: concrete as volumes, the other materials beside it. A copy written by 3.2.1 has only the names, volume and recipe are read back from them
function concCopy(d,kDef){ const rows=[], mats={}, C=d.conc||null, kg=Object.assign({},C&&C.kg), old={vol:0,sand:0,gravel:0,bag:0}; const n=x=>+x||0;
  Object.keys(d.locs||{}).forEach(rl=>{ const l=d.locs[rl], M=l.mats||[], add=[];
    if(l.conc) l.conc.forEach(c=>add.push({loc:rl,trade:c.trade,g:c.grade||"",vol:n(c.vol)}));
    else M.forEach(m=>{ const o=concOf(m.mat); if(!o||o.way!=="ready") return; const vol=n(m.qty), c=M.find(x=>{ const y=concOf(x.mat); return x.trade===m.trade&&y&&y.way==="site"&&y.g===o.g; });
      add.push({loc:rl,trade:m.trade,g:o.g,vol}); if(c&&vol>0){ old.bag=concOf(c.mat).bag; kg[o.g]=n(c.qty)*old.bag/vol; } });
    const tr=new Set(add.map(r=>r.trade)); if(!l.conc) M.forEach(m=>{ if(!tr.has(m.trade)) return; if(m.mat===CONC_AGG[0]) old.sand+=n(m.qty); if(m.mat===CONC_AGG[1]) old.gravel+=n(m.qty); });
    if(!l.conc) old.vol+=add.reduce((a,r)=>a+r.vol,0);
    rows.push(...add); mats[rl]=M.filter(m=>l.conc?!m.c:!(tr.has(m.trade)&&(concOf(m.mat)||CONC_AGG.includes(m.mat)))); });
  return {rows,mats,way:C&&C.way||"",k:g=>{ const z=kDef(g); return C?{bag:C.bag||z.bag,kg:kg[g]||z.kg,sand:n(C.sand)||z.sand,gravel:n(C.gravel)||z.gravel}:{bag:old.bag||z.bag,kg:kg[g]||z.kg,sand:old.vol&&old.sand?old.sand/old.vol:z.sand,gravel:old.vol&&old.gravel?old.gravel/old.vol:z.gravel}; }}; }
// one look at an older project: "ready" or "site" when only that one was ever bought, moved or reported. A request or report of 3.2.2 is a choice for one job and says nothing about the project
function concFirst(purchases,moves,reports){ const w=new Set(), own=new Set((moves||[]).filter(m=>m.job&&m.job.conc).map(m=>m.id)), pOwn=new Set((purchases||[]).filter(p=>(p.reqIds||[]).some(id=>own.has(id))).map(p=>p.id));
  const see=m=>{ const o=concOf(m.mat); if(o) w.add(o.way); };
  (purchases||[]).forEach(p=>{ if(!pOwn.has(p.id)||p.id==null) see(p); });
  (moves||[]).forEach(m=>{ if(own.has(m.id)||own.has(m.reqId)||(m.pid&&pOwn.has(m.pid))||m.status==="cancelled"||m.appr==="rejected") return; see(m); });
  (reports||[]).forEach(r=>{ if(r.conc||r.status==="rejected") return; (r.materials||[]).forEach(m=>{ if(+m.qty>0) see(m); }); });
  return w.size===1?[...w][0]:""; }
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{concName,concOpen,concOf,concLines,concFill,concAsks,concTwice,concShare,concRowLines,concCopy,concFirst});
