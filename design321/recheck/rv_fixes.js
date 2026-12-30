// reviewer: try small cures on the VARIANT rule; none may change the reader's 69 names
const {V,g,names69,L,N}=require('./rv_names.js');
const base=names69.map(n=>g(V,n));
const same=(T,f)=>{ let d=[]; names69.forEach((n,i)=>{ const b=(f?f(T,n):g(T,n)); if(b!==base[i]) d.push(n+':'+base[i]+'->'+b); }); return d; };
const show=(label,T,f,list)=>{ console.log('\n== '+label+' | changed among the 69:', JSON.stringify(same(T,f))); for(const n of list) console.log('   ',n.padEnd(30),'before',g(V,n).padEnd(9),'after',(f?f(T,n):g(T,n))); };
const rep=(T,key,idx,fn)=>T.map(([k,a,b],i)=>{ if(k!==key) return [k,a,b]; return fn(k,a,b); });
// 1 word fixes
let T1=V.map(([k,a,b])=>{
  if(k==='office') return [k,a,new RegExp(b.source.replace('ژووری کار','ژووری کار(?!ە)'))];
  if(k==='corridor') return [k,a,new RegExp(b.source.replace('ممر','ممر(?!ض)').replace('هۆڵی چوونەژوور','چوونە ?ژوور'))];
  if(k==='bedroom') return [k,new RegExp(a.source.replace('nurs','nursery'),'i'),b];
  return [k,a,b]; });
show('word fixes: ژووری کار(?!ە), ممر(?!ض), چوونە ?ژوور, nursery',T1,null,["ژووری کارەبا","ژووری کارەکەر","ژووری کارکردن","ژووری کار","غرفة الممرضات","ممر","هۆڵی چوونە ژوورەوە","چوونەژوورەوە","هۆڵی چوونەژوور","Nurse station","Nursery"]);
// 2 joiner rule: detect on the text before "with / and / + / & / مع / لەگەڵ / ile / ve"; fall back to the whole name
const J=/\s(?:with|and|ve|ile|مع|لەگەڵ)\s|\s*[+&\/]\s*/i;
const gj=(T,n)=>{ n=String(n||''); const m=J.exec(n); if(m&&m.index>0){ const a=g(T,n.slice(0,m.index)); if(a!=='other') return a; } return g(T,n); };
show('joiner rule on top of word fixes',T1,gj,["Master bedroom with bathroom","Master bedroom + bath","غرفة نوم مع حمام","ژووری نوستن لەگەڵ حەمام","Yatak odası + banyo","Bedroom with balcony","Living / Dining","Dining and living","Living + kitchen","Kitchen and dining","Guest WC","حمام غرفة النوم"]);
// 3 a name with a store word AND a stair word is a store; a name with a balcony word AND a kitchen word is a balcony
const pre=[["store",L("(?:stor|depo).*(?:stair|merdiven)|(?:stair|merdiven).*(?:stor|depo)"),N("(?:مخزن|كوگا|کۆگا|عەمبار).*(?:درج|سلم|پەیژە|پلیکانە|قادرمە)")],
           ["balcony",L("(?:kit|mutfak).*(?:balc|balkon)|(?:balc|balkon).*(?:kit|mutfak)"),N("(?:شرفة|بلكون|بالكون|باڵکۆن|بەلەکۆن).*(?:مطبخ|چێشتخانە|مەتبەخ)")]];
const T3=[...pre,...T1];
show('two pair rows first',T3,gj,["Store under stairs","Under stair store","مخزن تحت الدرج","کۆگای ژێر پەیژە","Merdiven altı depo","Kitchen balcony","بالكون المطبخ","باڵکۆنی چێشتخانە","Mutfak balkonu","Staircase","Store","Kitchen","Balcony"]);
// 4 Turkish capitals / no Turkish letters: fold before matching
const foldTr=s=>s.replace(/[İIı]/g,'i').replace(/[Şş]/g,'s').replace(/[Çç]/g,'c').replace(/[Ğğ]/g,'g').replace(/[Üü]/g,'u').replace(/[Öö]/g,'o').toLowerCase();
const T4=T3.map(([k,a,b])=>[k,new RegExp(foldTr(a.source).replace('[^a-zgusioc]','[^a-z]'),'i'),b]);
const g4=(T,n)=>gj(T,foldTr(String(n||'')));
show('Turkish fold',T4,g4,["GİRİŞ","KORİDOR","MERDİVEN","OFİS","MİSAFİR ODASI","KİLER","ÇAMAŞIR ODASI","ÇALIŞMA ODASI","Giris","Camasir odasi","Calisma odasi","Dus","LIVING ROOM","KITCHEN","DINING ROOM","Çocuk odası"]);
// 5 Arabic-script fold: one code point per look-alike letter, no tatweel / ZWNJ / marks
const foldAr=s=>s.replace(/[ً-ْـ‌‍]/g,'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[ةە]/g,'ه').replace(/[أإآ]/g,'ا');
const T5=T4.map(([k,a,b])=>[k,a,new RegExp(foldAr(b.source))]);
const g5=(T,n)=>gj(T,foldAr(foldTr(String(n||''))));
show('Arabic-script fold',T5,g5,["مکتب","بالکون","لوبی","معیشة","توالیت","شرفه","صاله","چيشتخانه","حمّام","ژووری نوستن","چێشتخانە","كوگا","غرفة النوم الرئيسية"]);
// all my names again with everything on, to see nothing went from right to wrong
