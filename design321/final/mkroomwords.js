// Writes ../roomwords.json: the word lists as they are SHOWN (to the builder in section 11, to the owner in his summary).
// Version 3 (after the third check). A word that begins with "+" was added after one of the checks and waits for the owner's reading.
// Every shown word is then tried as a room name and must give its row's type (so the table cannot drift from the rule).
const fs=require('fs');
const {roomTypeOf}=require('./roomrule.js');
const R=[
 {key:'bathroom',label:'Bathroom / WC',
  latin:['bath','wc','w.c','+w/c','+water closet','toilet','+toilte','shower','washroom','+wash room','+restroom','lav','powder','+en-suite','banyo','tuvalet','duş','lavabo'],
  arabic:['حمام','مرحاض','+مراحيض','تواليت','دورة مياه','+دورات المياه','مغاسل','+مغسلة','+صحيات','+مرافق','+مجموعة صحية','+مجاميع صحية','+وحدة صحية','+ميضأة','+وضوء','+دوش'],
  kurdish:['حەمام','گەرماو','تەوالێت','ئاودەست','+دەستشۆر','+سەرئاو','+مەرافق'],
  note:'"duş" only as a whole word. حمام is not read in حمام سباحة (swimming pool). مرافق is not read in مرافقين / مرافقة (companions). دوش must begin a word.'},
 {key:'kitchen',label:'Kitchen',
  latin:['+kitch','kit','+kichen','+ketchen','pantry','cook','mutfak','kiler','+çay ocağı'],
  arabic:['مطبخ','+مطابخ'],
  kurdish:['چێشتخانە','+چێشت خانە','مەتبەخ','موتبەخ','+ئاشپەزخانە'],
  note:'"kit" only as a whole word now ("kitch" reads Kitchen and Kitchenette). "cook" is not read in "Cook\'s room".'},
 {key:'stair',label:'Staircase',
  latin:['stair','+stiar','merdiven'],
  arabic:['درج','سلم','+سلالم','+ادراج'],
  kurdish:['پەیژە','پلیکانە','+پلەکان','+پێپلکە','قادرمە','+قاڵدرمە','+دەرەجە'],
  note:'درج, سلم, سلالم, ادراج must begin a word (so درج is not read in مدرج, and سلم not in a name like سلمان).'},
 {key:'balcony',label:'Balcony',
  latin:['balc','+belcon','terrace','+terace','veranda','porch','balkon','teras'],
  arabic:['شرفة','+شرفات','بلكون','بالكون','تراس','+تيراس','+طارمة'],
  kurdish:['باڵکۆن','بەلەکۆن','+بەلکۆن','هەیوان','+تەراس','+تێراس'],
  note:'شرفة must begin a word (so it is not read in مشرفة).'},
 {key:'corridor',label:'Corridor / lobby',
  latin:['corr','+corid','lobby','+loby','passage','entr','+enterance','foyer','hallway','+vestibule','koridor','antre','giriş','+rüzgarlık','hol'],
  arabic:['ممر','مدخل','لوبي','+كليدور','+موزع'],
  kurdish:['ڕاڕەو','چوونە ژوور','+کۆریدۆر','+ڕێڕەو','+مەمەڕ','+لۆبی','+مەدخەل','+داڵان'],
  note:'"hol" and "antre" only as whole words. ممر is not read in ممرض… (nurse). چوونە ژوور is read with or without the space. داڵان must begin a word (it stands inside منداڵان). No longer read: ردهة (in Iraq also a hospital ward) and دەروازە (a gate).'},
 {key:'store',label:'Store / laundry',
  latin:['stor','+stock','laund','+loundry','util','closet','+wic','+w.i.c','depo','+depolama','+sandık odası','+kömürlük','çamaşır'],
  arabic:['مخزن','+مخازن','+خزن','+خزين','+مستودع','+كيلر','غسيل','+غسالة'],
  kurdish:['کۆگا','عەمبار','+ئەمبار','جلشۆر','+جلشتن','+مەخزەن'],
  note:'"stor" is not read in "storey" / "story". "wic" (walk-in closet) and "depo" only as whole words. غسيل is not read in غسيل الكلى (dialysis) or غسيل السيارات (car wash).'},
 {key:'living',label:'Living room',
  latin:['liv','+leaving room','+setting room','lounge','recep','+recip','+resepsiyon','sitting','majlis','+majles','+diwan','oturma','+yaşam','+tv','misafir odası'],
  arabic:['معيشة','استقبال','جلوس','مجلس','ديوان','+ديوخانة','+مضيف','+كعدة','+غرفة العائلة'],
  kurdish:['ژووری دانیشتن','+دانیشتن','دیوەخان','+دیواخان','میوانخانە','+پێشوازی','+ژووری خێزان'],
  note:'"tv" only as a whole word. مجلس is not read in مجلس الادارة (board room). ديوان must begin a word.'},
 {key:'dining',label:'Dining room',
  latin:['dining','+dinning','+daining','diner','dinner','yemek'],
  arabic:['طعام','سفرة','+غرفة الاكل'],
  kurdish:['خواردن','ژووری نان'],
  note:'خواردن also covers نانخواردن, but not خواردنەوە (drinks). No type when the name also holds تحضير, اعداد or ئامادەکردن (food preparation).'},
 {key:'hall',type:'living',label:'Living room: the general words, tried after the dining words',
  latin:['salon','+saloon','hall','family'],arabic:['صالة','+صالون','+هول'],kurdish:['هۆڵ','+ساڵۆن'],
  note:'"hall" only as a whole word. "family" is not read in "Family bedroom". هول / هۆڵ must begin a word (so it is not read inside هەولێر). No type is given when the name also holds one of the stop words below.'},
 {key:'office',label:'Office',
  latin:['office','+ofice','study','work','workroom','workspace','+workstation','library','+manager','+admin','ofis','çalışma','büro','+müdür','+kütüphane'],
  arabic:['مكتب','+مكاتب','دراسة','مكتبة','+مدير','+ادارة','+محاسب','+سكرتارية'],
  kurdish:['نووسینگە','ئۆفیس','ژووری کار','+ژووری کارکردن','+ژووری کارگێڕی','+ژووری خوێندن','+کتێبخانە','+فەرمانگە','+بەڕێوەبەر'],
  note:'"work" only as a whole word (not "workshop"). ژووری کار is not read in ژووری کارەبا or ژووری کارەکەر. خوێندن is read only as ژووری خوێندن (not خوێندنگە, a school). دراسة must begin a word. No type when the name also holds قاعة (a hall), or is مجلس الادارة.'},
 {key:'bedroom',label:'Bedroom',
  latin:['bed','+badroom','master','+mbr','nursery','+kids room','+children\'s room','+baby room','+maid','+servant','yatak','+y. odası','çocuk odası','+bebek','+ebeveyn odası','+genç odası','+hizmetçi'],
  arabic:['نوم','+منام','+غرفة أطفال','+أطفال','+ماستر','+خادمة','+خدامة','+شغالة','+غرفة اولاد','+غرفة بنات','+غرفة الوالدين','+غرفة الخدم','+غرفة العرسان'],
  kurdish:['نوستن','ژووری خەو','خەوتن','+ژووری منداڵ','+ژووری مناڵ','+منداڵ','+ماستەر','+کارەکەر','+ژووری کچان','+ژووری کوڕان','+ژووری خزمەتکار'],
  note:'"nursery" replaces "nurs" (which also read "nurse"); it is not read in "Nursery class / school". "master" is not read in "Master control / plan / switch / panel / meter". The children words (kid, child, baby, أطفال, منداڵ) are read only with a room word, with a number, or alone, so "Kids pool" and حديقة الأطفال get no type. "maid" moved here from Store (designer\'s call). Kurdish نهۆم / نۆم (a storey) is not read as نوم.'},
 {key:'guest',type:'GUEST',label:'Guest room (question 5): tried last',
  latin:['guest','misafir'],arabic:['ضيوف','+ضيف','+خطار'],kurdish:['میوان'],
  note:'Tried after every other row, so "Guest WC" is a bathroom and "Guest bedroom" a bedroom. No type when the name also holds a parking word (parking, car park, garage, otopark, garaj, كراج, موقف, پارک).'}
];
const STOP={latin:['meeting','conference','prayer','gym','sport','wedding','event','exhibition','lecture','multi','banquet','assembly','exam','fitness','games','function','party','lift','elevator','waiting','operating','theatre','theater','cinema','billiard','ball','dance','mosque','church','class','training','seminar','town','city','municipal','beauty','hair','barber',
                   'spor','toplantı','düğün','konferans','sergi','çok amaçlı','nikah','oyun','namaz','ibadet','sinema','bekleme','tören','bilardo','ameliyat','güzellik','kuaför','antrenman'],
            arabic:['رياض','عرض','اجتماع','مؤتمر','أفراح','مناسبات','محاضر','صلاة','مصلى','عمليات','ولادة','طوارئ','امتحان','احتفالات','اعراس','العاب','متعددة','انتظار','بلياردو','لياقة','حديد','سينما','مطعم','حلاقة','تجميل'],
            kurdish:['کۆبوونەوە','وەرزش','ئاهەنگ','کۆنفرانس','پێشانگا','پێشانگە','نوێژ','بۆنە','شایی','تاقیکردنەوە','نەشتەرگەری','لەشجوانی','سیمینار','چاوەڕوانی','یاری','سینەما','مزگەوت','ئارایشت','سەرتاش']};
// shown joining words; WITH = the part behind is never read
const JOIN={with:['with','w/','ile','مع','لەگەڵ','بە'], and:['and','ve','و'], signs:['+','&','/',',','،','(','a dash with spaces']};
let bad=0,n=0;
for(const r of R){ const want=r.type==='GUEST'?'living':(r.type||r.key);
  for(const lang of ['latin','arabic','kurdish']) for(const w0 of r[lang]){ const w=w0.replace(/^\+/,''); n++;
    const got=roomTypeOf(w,'living'); if(got!==want){ bad++; console.log('SHOWN WORD DOES NOT GIVE ITS TYPE:',r.key,w,'->',got); } } }
for(const lang of ['latin','arabic','kurdish']) for(const w of STOP[lang]){ n++; const nm=(lang==='latin'?w+' hall':lang==='arabic'?'صالة '+w:'هۆڵی '+w); const got=roomTypeOf(nm,'living'); if(got!=='other'){ bad++; console.log('STOP WORD DOES NOT STOP:',nm,'->',got); } }
// every word of the rule's own lists must be shown somewhere (so the owner sees all of them): report what the table leaves out
const {W,STOP:RS}=require('./roomrule.js');
console.log('shown words tried:',n,'wrong:',bad);
const cnt=k=>R.reduce((a,r)=>a+r[k].length,0), nw=k=>R.reduce((a,r)=>a+r[k].filter(w=>w[0]==='+').length,0);
console.log('latin',cnt('latin'),'(new '+nw('latin')+')','arabic',cnt('arabic'),'(new '+nw('arabic')+')','kurdish',cnt('kurdish'),'(new '+nw('kurdish')+')');
console.log('rule lists: '+Object.keys(W).map(k=>k+' '+((W[k].la||[]).length+(W[k].ar||[]).length+(W[k].ku||[]).length+(W[k].start||[]).length)).join(', '));
console.log('stop words shown',STOP.latin.length+STOP.arabic.length+STOP.kurdish.length,'in the rule',RS.la.length+RS.ar.length+RS.ku.length);
if(!bad) fs.writeFileSync(__dirname+'/../roomwords.json',JSON.stringify({rows:R,stop:STOP,join:JOIN},null,1));
