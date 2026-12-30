// Writes ../roomwords.json: the word lists as they are SHOWN (to the builder in section 11, to the owner in his summary).
// A word that begins with "+" was added after the second check and waits for the owner's reading.
// Every shown word is then tried as a room name and must give its row's type (so the table cannot drift from the rule).
const fs=require('fs');
const {roomTypeOf}=require('./roomrule.js');
const R=[
 {key:'bathroom',label:'Bathroom / WC',
  latin:['bath','wc','w.c','+water closet','toilet','shower','washroom','+wash room','+restroom','lav','powder','banyo','tuvalet','duş','lavabo'],
  arabic:['حمام','مرحاض','تواليت','دورة مياه','مغاسل','+صحيات','+مرافق صحية'],
  kurdish:['حەمام','گەرماو','تەوالێت','ئاودەست','+دەستشۆر'],
  note:'"duş" only as a whole word. حمام is not read in حمام سباحة (swimming pool).'},
 {key:'kitchen',label:'Kitchen',latin:['kit','pantry','cook','mutfak','kiler'],arabic:['مطبخ'],kurdish:['چێشتخانە','مەتبەخ','موتبەخ']},
 {key:'stair',label:'Staircase',latin:['stair','merdiven'],arabic:['درج','سلم','+سلالم'],kurdish:['پەیژە','پلیکانە','قادرمە','+قاڵدرمە']},
 {key:'balcony',label:'Balcony',latin:['balc','terrace','veranda','porch','balkon','teras'],arabic:['شرفة','بلكون','بالكون','تراس','+طارمة'],kurdish:['باڵکۆن','بەلەکۆن','هەیوان','+تەراس']},
 {key:'corridor',label:'Corridor / lobby',
  latin:['corr','+corid','lobby','passage','entr','foyer','hallway','koridor','antre','giriş','hol'],
  arabic:['ممر','مدخل','ردهة','لوبي','+كليدور'],
  kurdish:['ڕاڕەو','دەروازە','چوونە ژوور','+کۆریدۆر','+ڕێڕەو','+مەمەڕ','+لۆبی'],
  note:'"hol" only as a whole word. ممر is not read in ممرض… (nurse). چوونە ژوور is read with or without the space.'},
 {key:'store',label:'Store / laundry',latin:['stor','laund','util','closet','+wic','depo','çamaşır'],arabic:['مخزن','غسيل'],kurdish:['کۆگا','عەمبار','جلشۆر','+مەخزەن'],
  note:'"stor" is not read in "storey" / "story". "wic" (walk-in closet) only as a whole word.'},
 {key:'living',label:'Living room',latin:['liv','lounge','recep','sitting','majlis','+diwan','oturma','misafir odası'],arabic:['معيشة','استقبال','جلوس','مجلس','ديوان'],kurdish:['ژووری دانیشتن','دیوەخان','میوانخانە','+پێشوازی']},
 {key:'dining',label:'Dining room',latin:['dining','+dinning','diner','dinner','yemek'],arabic:['طعام','سفرة'],kurdish:['خواردن','ژووری نان'],
  note:'خواردن also covers نانخواردن.'},
 {key:'hall',type:'living',label:'Living room: the general words, tried after the dining words',latin:['salon','+saloon','hall','family'],arabic:['صالة','+صالون','+هول'],kurdish:['هۆڵ','+ساڵۆن'],
  note:'"hall" only as a whole word. هول / هۆڵ must begin a word (so it is not read inside هەولێر). No type is given when the name also holds one of the stop words below.'},
 {key:'office',label:'Office',latin:['office','study','work','workroom','workspace','library','ofis','çalışma','büro'],arabic:['مكتب','دراسة','مكتبة'],kurdish:['نووسینگە','ئۆفیس','ژووری کار','+خوێندن','+کتێبخانە'],
  note:'"work" only as a whole word (not "workshop"). ژووری کار is not read in ژووری کارەبا or ژووری کارەکەر.'},
 {key:'bedroom',label:'Bedroom',latin:['bed','master','nursery','+kid','+child','+baby','+maid','yatak','çocuk odası','+bebek'],arabic:['نوم','+منام','+أطفال','+ماستر','+خادمة'],kurdish:['نوستن','ژووری خەو','خەوتن','+منداڵ','+کارەکەر'],
  note:'"nursery" replaces "nurs" (which also read "nurse"). "maid" moved here from Store (designer\'s call).'},
 {key:'guest',type:'GUEST',label:'Guest room (question 5): tried last',latin:['guest','misafir'],arabic:['ضيوف'],kurdish:['میوان'],
  note:'Tried after every other row, so "Guest WC" is a bathroom and "Guest bedroom" a bedroom.'}
];
const STOP={latin:['meeting','conference','prayer','gym','sport','wedding','event','exhibition','lecture','multi','banquet','spor','toplantı','düğün','konferans','sergi'],
            arabic:['رياض','عرض','اجتماع','مؤتمر','أفراح','مناسبات','محاضر'],kurdish:['کۆبوونەوە','وەرزش','ئاهەنگ','کۆنفرانس','پێشانگا','نوێژ']};
const JOIN=['with','and','+','&','/','ve','ile','مع','و','لەگەڵ'];
let bad=0,n=0;
for(const r of R){ const want=r.type==='GUEST'?'living':(r.type||r.key);
  for(const lang of ['latin','arabic','kurdish']) for(const w0 of r[lang]){ const w=w0.replace(/^\+/,''); n++;
    const got=roomTypeOf(w,'living'); if(got!==want){ bad++; console.log('SHOWN WORD DOES NOT GIVE ITS TYPE:',r.key,w,'->',got); } } }
for(const lang of ['latin','arabic','kurdish']) for(const w of STOP[lang]){ n++; const nm=(lang==='latin'?w+' hall':lang==='arabic'?'صالة '+w:'هۆڵی '+w); const got=roomTypeOf(nm,'living'); if(got!=='other'){ bad++; console.log('STOP WORD DOES NOT STOP:',nm,'->',got); } }
console.log('shown words tried:',n,'wrong:',bad);
const cnt=k=>R.reduce((a,r)=>a+r[k].length,0), nw=k=>R.reduce((a,r)=>a+r[k].filter(w=>w[0]==='+').length,0);
console.log('latin',cnt('latin'),'(new '+nw('latin')+')','arabic',cnt('arabic'),'(new '+nw('arabic')+')','kurdish',cnt('kurdish'),'(new '+nw('kurdish')+')');
if(!bad) fs.writeFileSync(__dirname+'/../roomwords.json',JSON.stringify({rows:R,stop:STOP,join:JOIN},null,1));
