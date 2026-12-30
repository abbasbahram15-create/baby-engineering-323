// FINAL room-type rule for the 3.2.1 design (reference for the builder; the app's copy goes in boq/rules_core.js with the unit table).
// Steps: 1 fold the name, 2 if it holds a joining word try the part before it, 3 pair rows, 4 ordered rows, first hit wins.
// GUEST = type given to a plain "guest room" (owner's answer): 'living' | 'bedroom' | 'split' (English bedroom, others living)
const fold=s=>String(s==null?'':s)
  .replace(/[ً-ْـ‌‍ٰ]/g,'')        // small marks, lengthening line, hidden joiners
  .replace(/[İIı]/g,'i').toLowerCase()
  .replace(/ş/g,'s').replace(/ç/g,'c').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o')
  .replace(/[يىێ]/g,'ی').replace(/ك/g,'ک').replace(/[ةە]/g,'ه').replace(/[أإآ]/g,'ا')
  .replace(/ۆ/g,'و').replace(/ڵ/g,'ل').replace(/ڕ/g,'ر')
  .replace(/\s+/g,' ').trim();
// word lists as people write them; they are folded here, so one spelling per word is enough
const W={
 bathroom:{la:["bath","wc","w\\.c","water closet","toilet","shower","wash ?room","restroom","lav","powder","banyo","tuvalet","duş\\b","lavabo"],
           ar:["حمام(?! ?سباح)","مرحاض","تواليت","دورة مياه","مغاسل","صحيات","مرافق صحية"],
           ku:["حەمام","گەرماو","تەوالێت","ئاودەست","دەستشۆر"]},
 kitchen:{la:["kit","pantry","cook","mutfak","kiler"],ar:["مطبخ"],ku:["چێشتخانە","مەتبەخ","موتبەخ"]},
 stair:{la:["stair","merdiven"],ar:["درج","سلم","سلالم"],ku:["پەیژە","پلیکانە","قادرمە","قاڵدرمە"]},
 balcony:{la:["balc","terrace","veranda","porch","balkon","teras"],ar:["شرفة","بلكون","بالكون","تراس","طارمة"],ku:["باڵکۆن","بەلەکۆن","هەیوان","تەراس"]},
 corridor:{la:["corr","corid","lobby","passage","entr","foyer","hallway","koridor","antre","giriş","hol(?:ü)?\\b"],
           ar:["ممر(?!ض)","مدخل","ردهة","لوبي","كليدور"],
           ku:["ڕاڕەو","دەروازە","چوونە ?ژوور","کۆریدۆر","ڕێڕەو","مەمەڕ","لۆبی"]},
 store:{la:["stor(?!e?y)","laund","util","closet","wic\\b","depo","çamaşır"],ar:["مخزن","غسيل"],ku:["کۆگا","عەمبار","جلشۆر","مەخزەن"]},
 living:{la:["liv","lounge","recep","sitting","majlis","diwan","oturma","misafir odası"],
         ar:["معيشة","استقبال","جلوس","مجلس","ديوان"],
         ku:["ژوو?ری دانیشتن","دیوەخان","میوانخانە","پێشوازی"]},
 dining:{la:["dining","dinning","diner","dinner","yemek"],ar:["طعام","سفرة"],ku:["خواردن","ژوو?ری نان"]},
 hall:{la:["salon","saloon","hall\\b","family"],ar:["صالة","صالون"],ku:["ساڵۆن"],start:["هول"]},   // هول also stands for هۆڵ / هۆل once folded; it must begin a word
 office:{la:["office","study","work(?:room|space)?\\b","library","ofis","çalışma","büro"],ar:["مكتب","دراسة","مكتبة"],ku:["نووسینگە","ئۆفیس","ژوو?ری کار(?!ە)","خوێندن","کتێبخانە"]},
 bedroom:{la:["bed","master","nursery","kid(?:s|['’]s)?(?: ?room| ?\\d|$)","child(?:ren)?(?:['’]?s)?(?: ?room| ?\\d|$)","bab(?:y|ies)(?:['’]?s)?(?: ?room| ?\\d|$)","maid","yatak","çocuk odası","bebek"],ar:["نوم","منام","غرفة? ?(?:ال)?أطفال","^(?:ال)?أطفال ?[0-9٠-٩]*$","ماستر","خادمة"],ku:["نوستن","ژوو?ری خەو","خەوتن","ژوو?ری منداڵ","^منداڵ(?:ان)? ?[0-9٠-٩]*$","کارەکەر"]},
 guest:{la:["guest","misafir"],ar:["ضيوف"],ku:["میوان"]}
};
// a hall for one of these uses is no living room: the hall row gives no type
const STOP={la:["meeting","conference","prayer","gym","sport","wedding","event","exhibition","lecture","multi","banquet","spor","toplantı","düğün","konferans","sergi"],
            ar:["رياض","عرض","اجتماع","مؤتمر","أفراح","مناسبات","محاضر"],ku:["کۆبوونەوە","وەرزش","ئاهەنگ","کۆنفرانس","پێشانگا","نوێژ"]};
const JOIN=["with","and","ve","ile","مع","و","لەگەڵ"];   // and the signs + & /
const LB="(?:^|[^a-z0-9])";                               // a Latin word must begin a word
const AB="(?:^|[\\s(\\-/])(?:ال)?";                       // "must begin a word" for Arabic / Kurdish words that need it
const laRe=a=>new RegExp(LB+"(?:"+a.map(fold).join("|")+")");
const arRe=a=>new RegExp(a.map(fold).join("|"));
const mk=k=>{ const w=W[k], parts=[]; if(w.la&&w.la.length) parts.push(laRe(w.la)); const any=[...(w.ar||[]),...(w.ku||[])]; if(any.length) parts.push(arRe(any)); if(w.start) parts.push(new RegExp(AB+"(?:"+w.start.map(fold).join("|")+")")); return n=>parts.some(r=>r.test(n)); };
const T={}; for(const k in W) T[k]=mk(k);
const stopT=(()=>{ const a=laRe(STOP.la), b=arRe([...STOP.ar,...STOP.ku]); return n=>a.test(n)||b.test(n); })();
const JRE=new RegExp("\\s(?:"+JOIN.map(fold).join("|")+")\\s|\\s*[+&/]\\s*");
function detect(n,GUEST){
  if(T.store(n)&&(T.stair(n)||T.kitchen(n))) return "store";   // a store under the stairs; the kitchen's store
  if(T.balcony(n)&&T.kitchen(n)) return "balcony";    // the kitchen's balcony
  for(const k of ["bathroom","kitchen","stair","balcony","corridor","store","living","dining"]) if(T[k](n)) return k;
  if(T.hall(n)&&!stopT(n)) return "living";
  for(const k of ["office","bedroom"]) if(T[k](n)) return k;
  if(T.guest(n)) return GUEST==="split" ? (/[a-z]/.test(n)&&!/misafir/.test(n)?"bedroom":"living") : GUEST;
  return "other";
}
function roomTypeOf(name,GUEST){
  GUEST=GUEST||"living";
  const n=fold(name); if(!n) return "other";
  const m=JRE.exec(n);
  if(m&&m.index>0){ const a=detect(n.slice(0,m.index),GUEST); if(a!=="other") return a; }
  return detect(n,GUEST);
}
module.exports={roomTypeOf,fold,W,STOP,JOIN};
