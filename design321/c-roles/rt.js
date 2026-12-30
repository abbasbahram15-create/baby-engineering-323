// old rule (catalog.js:535-551) against a proposed rule, on names from the demo, the findings and the three other languages
const OLD={bedroom:/bed|master|guest|nurs|غرفة نوم/i,living:/liv|lounge|recep|salon|family|sitting|majlis|hall\b/i,dining:/din/i,kitchen:/kit|pantry|cook|مطبخ/i,bathroom:/bath|wc|toilet|shower|wash|lav|powder|حمام/i,corridor:/corr|lobby|passage|entr|foyer|hallway/i,balcony:/balc|terr|veranda|porch/i,stair:/stair|درج/i,store:/stor|laund|util|maid|closet/i,office:/off|study|work|library/i};
const oldG=n=>{ for(const k in OLD) if(OLD[k].test(n||"")) return k; return "other"; };
// proposed: Latin words must START a word (\b...), wet rooms and kitchen are tested before bedroom, plus Arabic / Kurdish / Turkish words
const L=s=>new RegExp("(?:^|[^a-zğüşıöç])(?:"+s+")","i"), N=s=>new RegExp(s);
const NEW=[
 ["bathroom",L("bath|wc|w\\.c|toilet|shower|washroom|lav|powder|banyo|tuvalet|duş|lavabo"),N("حمام|حمّام|مرحاض|تواليت|دورة مياه|مغاسل|حەمام|گەرماو|تەوالێت|ئاودەست")],
 ["kitchen",L("kit|pantry|cook|mutfak|kiler"),N("مطبخ|چێشتخانە|مەتبەخ|موتبەخ")],
 ["stair",L("stair|merdiven"),N("درج|سلم|سلّم|پەیژە|پلیکانە|قادرمە")],
 ["balcony",L("balc|terrace|veranda|porch|balkon|teras"),N("شرفة|بلكون|بالكون|تراس|باڵکۆن|بەلەکۆن|هەیوان")],
 ["corridor",L("corr|lobby|passage|entr|foyer|hallway|koridor|antre|giriş|hol\\b"),N("ممر|مدخل|ردهة|لوبي|ڕاڕەو|راڕەو|دەروازە|هۆڵی چوونەژوور")],
 ["store",L("stor|laund|util|maid|closet|depo|kiler|çamaşır"),N("مخزن|غسيل|كوگا|کۆگا|عەمبار|جلشۆر")],
 ["living",L("liv|lounge|recep|salon|family|sitting|majlis|hall\\b|oturma|misafir odası"),N("صالة|معيشة|استقبال|جلوس|مجلس|ديوان|هۆڵ|ژووری دانیشتن|دیوەخان|میوانخانە")],
 ["dining",L("din(?:ing|er|ner)|yemek"),N("طعام|سفرة|نانخواردن|ژووری نان")],
 ["office",L("office|study|work(?:room|space)?\\b|library|ofis|çalışma|büro"),N("مكتب|دراسة|مكتبة|نووسینگە|ئۆفیس|ژووری کار")],
 ["bedroom",L("bed|master|guest|nurs|yatak|çocuk odası|misafir"),N("غرفة نوم|نوم|غرفة الضيوف|ژووری نوستن|نوستن|ژووری خەو|خەوتن")]
];
const newG=n=>{ n=String(n||""); for(const [k,a,b] of NEW) if(a.test(n)||b.test(n)) return k; return "other"; };
const names=["Living room","Kitchen","Master bedroom","Bedroom 2","Bedroom 3","Bathroom","Guest WC","Corridor","Guest toilet","Guest bathroom","Master bathroom","Building entrance","Stair landing","Landing","Dining room","Living / Dining","Guest room","Delivery room","Coffee corner","Entrance hall","Hall","Store","Laundry","Office","Balcony","Staircase","Maid room","Reading room","Bedroom balcony","Kids bedroom","W.C.","Shower","Family living","Majlis","Banyo","Mutfak","Yatak odası","Salon","Balkon","Tuvalet","Koridor","Oturma odası","Yemek odası","Merdiven","حمام","مطبخ","غرفة نوم","غرفة نوم رئيسية","صالة","غرفة الطعام","ممر","شرفة","مخزن","مكتب","درج","حمام الضيوف","ژووری نوستن","چێشتخانە","حەمام","تەوالێت","هۆڵ","ژووری دانیشتن","ژووری نانخواردن","ڕاڕەو","باڵکۆن","کۆگا","نووسینگە","پەیژە","گەرماو"];
let ch=0; for(const n of names){ const a=oldG(n), b=newG(n); if(a!==b) ch++; console.log((a===b?"  ":"* ")+n.padEnd(22)+" old="+a.padEnd(9)+" new="+b); }
console.log("changed",ch,"of",names.length);
