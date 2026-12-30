// FINAL room-type rule for the 3.2.1 design, version 3 (after the third check, 13 Dec 2026).
// Reference for the builder; the app's copy goes in boq/rules_core.js with the unit table (roomtable.js).
// Principle: a wrong type is worse than no type (a wrong type fills a room with the wrong items).
// Steps: 1 fold the name, 2 drop a Turkish "-li / -lu" word ("with ..."), 3 if the name holds a joining word try the part before it,
//        4 pair rows, 5 ordered rows, first hit wins.
// GUEST = type given to a plain "guest room" (owner's answer): 'living' | 'bedroom' | 'split' (Latin-letter names bedroom, others living)
const fold=s=>String(s==null?'':s)
  .replace(/[ً-ْـ‌‍ٰ]/g,'')        // small marks, lengthening line, hidden joiners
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
const WITH=["with","w/","w","ile","مع","لەگەڵ","لە گەڵ","بە"];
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
// every listed Arabic-script word, for و and ب written joined to the next word (غرفة نوم وحمام, غرفة نوم بحمام)
const ALLAR=[]; for(const k in W){ for(const x of [...(W[k].ar||[]).map(fold),...(W[k].ku||[]).map(kuFold),...(W[k].start||[]).map(fold)]) if(x.indexOf("^")<0) ALLAR.push(x); }
const WITHRE=new RegExp("^\\s(?:"+WITH.map(fold).join("|")+")\\s$|^\\sب$");
const JRE=new RegExp("\\s(?:"+[...WITH,...AND].map(fold).join("|")+")\\s|\\s*[+&/]\\s*|\\s-\\s|[,،]\\s*|\\s*\\(|\\sو(?=(?:ال)?(?:"+ALLAR.join("|")+"))|\\sب(?=(?:ال)?(?:"+ALLAR.join("|")+"))");
function detect(n,GUEST){
  if(T.store(n)&&(T.stair(n)||T.kitchen(n))) return "store";   // a store under the stairs; the kitchen's store
  if(T.balcony(n)&&T.kitchen(n)) return "balcony";    // the kitchen's balcony
  for(const k of ["bathroom","kitchen","stair","balcony","corridor","store","living","dining"]) if(T[k](n)) return k;
  if(T.hall(n)&&!stopT(n)) return "living";
  for(const k of ["office","bedroom"]) if(T[k](n)) return k;
  if(T.guest(n)) return GUEST==="split" ? (!/[؀-ۿ]/.test(n)&&!/misafir/.test(n)?"bedroom":"living") : GUEST;
  return "other";
}
function typeOfFolded(n,GUEST){
  // Turkish "-li / -lu" = "with": "Banyolu yatak odası" is a bedroom; the word is dropped before reading
  // (only a word whose stem is itself a listed room word is dropped, so "çok amaçlı" stays)
  const s=n.replace(/(^|\s)([a-z]{3,})l[iu](?=\s|$)/g,(all,sp,stem)=>detect(stem,GUEST)!=="other"?" ":all).replace(/\s+/g,' ').trim();
  if(s&&s!==n) return typeOfFolded(s,GUEST);
  const m=JRE.exec(n);
  if(m&&m.index>0){ const first=n.slice(0,m.index), a=detect(first,GUEST); if(a!=="other") return a;
    if(WITHRE.test(m[0])||unitT(first)) return "other"; }
  if(!m){ const i=n.indexOf("-"); if(i>0){ const a=detect(n.slice(0,i),GUEST), b=detect(n.slice(i+1),GUEST); if(a!=="other"&&b!=="other") return a; } }
  return detect(n,GUEST);
}
function roomTypeOf(name,GUEST){
  GUEST=GUEST||"living";
  // Kurdish نۆم / نهۆم (storey) must not be read as the Arabic نوم (sleep) once folded
  const n=fold(String(name==null?"":name).replace(/نۆم/g,"نۆ§م")); if(!n) return "other";
  return typeOfFolded(n,GUEST);
}
module.exports={roomTypeOf,fold,W,STOP,JOIN:[...WITH,...AND],WITH,AND,UNIT};
