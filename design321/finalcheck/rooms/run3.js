// Items 4 and 5: joining words; the paper's own statements.
const fs=require('fs'), path=require('path');
const {show,three,roomTypeOf,fold,W,STOP,JOIN}=require('./lib.js');
const G={
 'join: Arabic و written joined to the next word':['غرفة نوم وحمام','هول ومطبخ','صالة ومطبخ','مطبخ وهول','استقبال وطعام','طعام ومعيشة','غرفة نوم وبلكونة','مكتب ومخزن','هول وممر','مطبخ ومخزن','حمام وغرفة نوم'],
 'join: Arabic و with spaces':['غرفة نوم و حمام','هول و مطبخ','طعام و معيشة','مكتب و مخزن'],
 'join: first part has no known word':['غرفة مع حمام','غرفة 2 مع حمام','محل مع حمام','محل مع مخزن','شقة مع مطبخ','غرفة مع بلكونة','Room with bathroom','Room 3 + WC','Shop with WC','Shop with store','Suite with kitchenette','Unit A with balcony','ژوور لەگەڵ حەمام','دوکان لەگەڵ کۆگا','Oda + banyo','Dükkan ve depo','Block A / Bathroom','Flat 2 / Kitchen'],
 'join: other ways to join':['غرفة نوم بحمام','غرفة نوم - حمام','غرفة نوم، حمام','غرفة نوم (حمام داخلي)','هول - مطبخ','ژووری نوستن لە گەڵ حەمام','ژووری نوستن له‌گه‌ڵ حەمام','ژووری نوستن لەگەل حەمام','ژووری نوستن بە حەمامەوە','هۆڵ وچێشتخانە','Banyolu yatak odası','Ebeveyn banyolu yatak odası','Balkonlu oda','Mutfaklı salon','Salon-Mutfak','SALON - MUTFAK','Yatak odası (banyolu)','Bedroom-Bathroom','Bed, bath','Dining-Kitchen','Living, kitchen','Bedroom w bath','Bedroom w/ bath'],
 'join: listed words and signs':['ژووری نوستن و حەمام','هۆڵ و مەتبەخ','ژووری نوستن + حەمام','Yatak odası ve banyo','Yatak odası ile banyo','Salon ve mutfak','Banyo ile WC','Office with toilet','Bedroom AND bathroom','Bed&Bath','Store and office','Hall and stairs','Kitchen and store','Store and kitchen','Kitchen with balcony','W/C','A/C room','M&E room','1/2 Bath','Bedroom en-suite'],
 'paper: examples':['Master bathroom','Master bedroom with bathroom','صالة طعام','Kitchen','Kitchenette','Kit'],
 'paper: hall with meeting / prayer / sport':['Meeting hall','Prayer hall','Sports hall','صالة اجتماعات','صالة الصلاة','صالة رياضية','هۆڵی کۆبوونەوە','هۆڵی نوێژ','هۆڵی وەرزش','Toplantı salonu','Namaz salonu','İbadet salonu','Spor salonu'],
 'paper: look-alike letters':['معيشة','معىشة','معێشة','معیشة','چێشتخانە','چيشتخانە','چىشتخانە','مكتب','مکتب','كۆگا','صالة','صالە','صاله','حەمام','حةمام','حهمام','غرفة أطفال','غرفة إطفال','غرفة آطفال','غرفة اطفال','کۆگا','کوگا','هۆڵ','هۆل','ڕاڕەو','رارەو'],
 'paper: letters that are NOT treated the same':['ھۆڵ','ھەیوان','ژووری نووستن','نوسینگە','هۆڵی کۆبونەوە','حه مام','ته والێت','هه یوان','ده ستشۆر','صالة موتمرات','گەرماو','گرماو'],
 'paper: small rules':['حمام سباحة','حمام سباحه','حمام السباحة','حمامات السباحة','ممرض','غرفة الممرضين','ممر','ژووری کارەبا','ژووری کارەکەر','ژووری کار','هەولێر','هۆڵی هەولێر','نانخواردن','چوونە ژوور','چوونەژوور','Duş','Duşakabin','Hol','Holding','Hall','Hallmark room','WIC','Wicket','Work','Workshop','Working area','Works','Storey','Story','Stores','Store 2'],
 'paper: six rare names':['Bathroom lobby','WC lobby','Guest parking',"Cook's room",'Su deposu','ردهة المرضى'],
 'paper: guest':['Guest WC','Guest bedroom','misafir odası','Misafir odası','MİSAFİR ODASI','Misafir Odasi','Misafir odalari','Guest room','غرفة ضيوف','ژووری میوان','غرفة ضيوف A','ژووری میوان B2','Guest'],
};
for(const g of Object.keys(G)){ console.log('== '+g); for(const n of G[g]) console.log('  '+n.padEnd(30)+' -> '+show(n)); }
// every stop word together with a hall word must give no type
console.log('== stop words with a hall word');
let bad=0;
for(const s of STOP.la){ for(const n of [s+' hall',s+' salonu']){ const t=three(n); if(t.some(x=>x!=='other')){ bad++; console.log('  NOT STOPPED',n,t.join('/')); } } }
for(const s of STOP.ar){ for(const n of ['صالة '+s,'هول '+s]){ const t=three(n); if(t.some(x=>x!=='other')){ bad++; console.log('  NOT STOPPED',n,t.join('/')); } } }
for(const s of STOP.ku){ for(const n of ['هۆڵی '+s,'ساڵۆنی '+s]){ const t=three(n); if(t.some(x=>x!=='other')){ bad++; console.log('  NOT STOPPED',n,t.join('/')); } } }
console.log('  stop words not stopped:',bad);
// the paper's table (summary.txt 107-118, 120-122) against roomwords.json
const J=require(path.join(__dirname,'..','..','roomwords.json'));
const S=fs.readFileSync(path.join(__dirname,'..','summary.txt'),'utf8').split('\n');
const line=i=>S[i-1].replace(/^\s*\d+\s+/,'');
const split=s=>s.split(/\s*[,،]\s*/).map(x=>x.trim()).filter(Boolean);
let diff=0;
J.rows.forEach((r,i)=>{ const c=line(107+i).split(' | '); const want={latin:r.latin,arabic:r.arabic,kurdish:r.kurdish}; const got={latin:split(c[1]||''),arabic:split(c[2]||''),kurdish:split(c[3]||'')};
  for(const k of ['latin','arabic','kurdish']){ const a=want[k].map(w=>w.replace(/^\+/,'')), b=got[k]; const miss=a.filter(w=>!b.includes(w)), extra=b.filter(w=>!a.includes(w)); if(miss.length||extra.length){ diff++; console.log('  TABLE DIFF row',r.key,k,'not in paper:',miss,'only in paper:',extra); } } });
const st=[split(line(120).replace(/^.*?: /,'').replace(/; and in Arabic and Kurdish:$/,'')),split(line(121)),split(line(122))];
[['latin',st[0]],['arabic',st[1]],['kurdish',st[2]]].forEach(([k,b])=>{ const a=J.stop[k]; const miss=a.filter(w=>!b.includes(w)), extra=b.filter(w=>!a.includes(w)); if(miss.length||extra.length){ diff++; console.log('  STOP DIFF',k,'not in paper:',miss,'only in paper:',extra); } });
console.log('== paper table against roomwords.json: differences',diff);
console.log('paper join words (line 104):',(line(104).match(/joining word \(([^)]*)\)/)||[])[1]);
console.log('rule join words:',JOIN.join(', '),'and + & /');
console.log('paper mentions pair rows:',/pair|under the stair|kitchen balcony/i.test(S.slice(102).join('\n')));
