// reviewer's own check of the VARIANT rule (decision 26) on further names. Read-only: loads c-roles/rt.js as text.
const fs=require('fs');
const src=fs.readFileSync(__dirname+'/../c-roles/rt.js','utf8');
const L=s=>new RegExp("(?:^|[^a-zğüşıöç])(?:"+s+")","i"), N=s=>new RegExp(s);
const NEW=eval(src.slice(src.indexOf('const NEW=')+10, src.indexOf('];',src.indexOf('const NEW='))+1));
const names69=eval(src.slice(src.indexOf('const names=')+12, src.indexOf('];',src.indexOf('const names='))+1));
const g=(T,n)=>{ n=String(n||""); for(const [k,a,b] of T) if(a.test(n)||b.test(n)) return k; return "other"; };
const why=(T,n)=>{ n=String(n||""); for(const [k,a,b] of T){ let m=a.exec(n)||b.exec(n); if(m) return k+" <- '"+m[0].trim()+"'"; } return "other"; };
const V=[];
for(const [k,a,b] of NEW){
  if(k==='living'){ V.push(['living',L("liv|lounge|recep|family|sitting|majlis|oturma|misafir odası"),N("معيشة|استقبال|جلوس|مجلس|ديوان|ژووری دانیشتن|دیوەخان|میوانخانە")]); }
  else if(k==='dining'){ V.push([k,a,b]); V.push(['living',L("salon|hall\\b"),N("صالة|هۆڵ")]); }
  else V.push([k,a,b]);
}
module.exports={V,NEW,g,why,names69,L,N};
if(require.main===module){
const T=[ // [name, expected type, language/comment]
 // English
 ["Guest sitting room","living"],["Prayer room","other"],["Generator room","other"],["Garage","other"],["Roof","other"],["Water tank room","other"],
 ["Guard room","other"],["Driver's room","other"],["Maid's room","bedroom?"],["Family living room","living"],["Master bedroom with bathroom","bedroom"],
 ["Master bedroom + bath","bedroom"],["Children's room","bedroom"],["Kids room","bedroom"],["Laundry","store"],["Pantry","kitchen|store"],["Store","store"],
 ["Open kitchen","kitchen"],["Dining and living","living|dining"],["Entrance","corridor"],["Lobby","corridor"],["Corridor","corridor"],["Stairs","stair"],
 ["Lift","other"],["Lift lobby","corridor"],["Shop","other"],["Shop 1","other"],["Office","office"],["Meeting room","other"],["Reception","living|corridor"],
 ["Balcony","balcony"],["Terrace","balcony"],["Garden","other"],["Kitchen balcony","balcony"],["Store under stairs","store"],["Under stair store","store"],
 ["Nurse station","other"],["Nurses room","other"],["Guest room","living?"],["Guest","living?"],["Dinning room","dining"],["Coridor","corridor"],
 ["Diwan","living"],["Diwaniya","living"],["Saloon","living"],["Wash room","bathroom"],["Bathroom lobby","corridor"],["WC lobby","corridor"],
 ["Family dining","dining"],["Meeting hall","other"],["Prayer hall","other"],["Gym hall","other"],["Workshop","other"],["Showroom","other"],
 ["Electrical room","other"],["Staff room","other"],["Dressing room","other"],["Walk-in closet","store"],["Master suite","bedroom"],["Kitchen store","store"],
 ["Roof stair room","stair"],["Bedroom with balcony","bedroom"],["Hall","living"],["Main hall","living"],["Stair hall","stair"],["Car parking","other"],
 ["Guest parking","other"],["Cook's room","other"],["Storey void","other"],["Living + kitchen","living|kitchen"],["Lavatory","bathroom"],["Restroom","bathroom"],
 // Turkish
 ["Misafir odası","living"],["Misafir yatak odası","bedroom"],["Misafir banyosu","bathroom"],["Ebeveyn yatak odası","bedroom"],["Ebeveyn banyosu","bathroom"],
 ["Çocuk odası","bedroom"],["Oturma odası","living"],["Yemek odası","dining"],["Açık mutfak","kitchen"],["Kiler","store|kitchen"],["Giriş holü","corridor"],
 ["Mutfak balkonu","balcony"],["Merdiven altı depo","store"],["Çamaşır odası","store"],["Su deposu","other"],["Spor salonu","other"],["Toplantı salonu","other"],
 ["Toplantı odası","other"],["Çalışma odası","office"],["Teras","balcony"],["Garaj","other"],["Bebek odası","bedroom"],["Yatak odası + banyo","bedroom"],
 ["GİRİŞ","corridor"],["KORİDOR","corridor"],["MERDİVEN","stair"],["OFİS","office"],["MİSAFİR ODASI","living"],["KİLER","store|kitchen"],["MUTFAK","kitchen"],["BANYO","bathroom"],["ÇAMAŞIR ODASI","store"],["DUŞ","bathroom"],["YATAK ODASI","bedroom"],["ÇALIŞMA ODASI","office"],
 // Arabic
 ["غرفة نوم رئيسية","bedroom"],["غرفة نوم مع حمام","bedroom"],["حمام غرفة النوم الرئيسية","bathroom"],["غرفة الضيوف","living?"],["غرفة ضيوف","living?"],
 ["استقبال","living"],["غرفة المعيشة","living"],["غرفة جلوس عائلية","living"],["هول","living"],["الهول","living"],["صالون","living"],["كليدور","corridor"],
 ["طارمة","balcony"],["صحيات","bathroom"],["مرافق صحية","bathroom"],["غرفة منام","bedroom"],["منام","bedroom"],["غرفة الأطفال","bedroom"],["غرفة اطفال","bedroom"],
 ["غرفة ماستر","bedroom"],["مخزن تحت الدرج","store"],["بيت الدرج","stair"],["سلالم","stair"],["بالكون المطبخ","balcony"],["بلكونة","balcony"],
 ["غرفة الممرضات","other"],["غرفة الخادمة","other|bedroom"],["غرفة الحارس","other"],["غرفة السائق","other"],["غرفة المولدة","other"],["كراج","other"],
 ["مصلى","other"],["حديقة","other"],["سطح","other"],["خزان الماء","other"],["صالة رياضية","other"],["صالة العرض","other"],["قاعة اجتماعات","other"],
 ["غرفة غسيل","store"],["مطبخ مفتوح","kitchen"],["صالة ومطبخ","living|kitchen"],["غرفة الطعام","dining"],["مدخل","corridor"],["ممر","corridor"],
 ["مكتب","office"],["مكتب الاستقبال","office|living"],["ردهة المرضى","other"],["محل","other"],["مصعد","other"],["حمام سباحة","other"],
 // Arabic words typed on a Kurdish / Persian keyboard (ک U+06A9, ی U+06CC) or with ه for ة
 ["مکتب","office"],["بالکون","balcony"],["لوبی","corridor"],["معیشة","living"],["توالیت","bathroom"],["شرفه","balcony"],["صاله","living"],
 // Kurdish (Sorani)
 ["ژووری نوستنی سەرەکی","bedroom"],["ژووری نوستن لەگەڵ حەمام","bedroom"],["ژووری منداڵان","bedroom"],["ژووری میوان","living?"],["ژووری میوانان","living?"],
 ["هۆڵی خێزان","living"],["ساڵۆن","living"],["سالۆن","living"],["هۆل","living"],["هول","living"],["ژووری کارەبا","other"],["ژووری کارەکەر","other|bedroom"],
 ["ژووری کارکردن","office"],["ژووری خوێندن","office"],["کتێبخانە","office"],["ژووری خواردن","dining"],["هۆڵی چوونە ژوورەوە","corridor"],["چوونەژوورەوە","corridor"],
 ["کۆریدۆر","corridor"],["ڕێڕەو","corridor"],["مەمەڕ","corridor"],["لۆبی","corridor"],["مەخزەن","store"],["کۆگای ژێر پەیژە","store"],["باڵکۆنی چێشتخانە","balcony"],
 ["بالکۆن","balcony"],["تەراس","balcony"],["ژووری جلشۆری","store"],["پێپلیکانە","stair"],["قاڵدرمە","stair"],["ژووری مۆلیدە","other"],["گەراج","other"],
 ["سەربان","other"],["باخچە","other"],["ژووری پاسەوان","other"],["ژووری شۆفێر","other"],["نوێژخانە","other"],["تانکی ئاو","other"],["دوکان","other"],
 ["ژووری کۆبوونەوە","other"],["هۆڵی کۆبوونەوە","other"],["هۆڵی وەرزش","other"],["پێشوازی","living|corridor"],["ئاسانسۆر","other"],["چێشتخانەی کراوە","kitchen"],
 ["تەوالێتی میوان","bathroom"],["دەستشۆر","bathroom"],["چيشتخانه","kitchen"],["ژوری نوستن","bedroom"],["حەمامی ژووری نوستن","bathroom"],["ژووری دانیشتنی خێزان","living"]
];
let wrong=0, miss=0, ok=0;
for(const [n,exp] of T){
  const got=g(V,n); const e=exp.replace('?','').split('|');
  const good=e.includes(got);
  const tag=good?'  ok ':(got==='other'?' MISS':'WRONG');
  if(good) ok++; else if(got==='other') miss++; else wrong++;
  console.log(tag, n.padEnd(30), 'got', why(V,n).padEnd(26), 'want', exp);
}
console.log('names',T.length,'ok',ok,'wrong type',wrong,'missed (fell to Other)',miss);
}
