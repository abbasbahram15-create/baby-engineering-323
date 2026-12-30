// designer's check of the proposed room-type rule (c-roles/rt.js) against names that hold a "hall" word and a dining word
const fs=require('fs');
const src=fs.readFileSync(__dirname+'/../c-roles/rt.js','utf8');
// take the reader's NEW table and names list as they are
const L=s=>new RegExp("(?:^|[^a-zğüşıöç])(?:"+s+")","i"), N=s=>new RegExp(s);
const NEW=eval(src.slice(src.indexOf('const NEW=')+10, src.indexOf('];',src.indexOf('const NEW='))+1));
const names=eval(src.slice(src.indexOf('const names=')+12, src.indexOf('];',src.indexOf('const names='))+1));
const g=(T,n)=>{ n=String(n||""); for(const [k,a,b] of T) if(a.test(n)||b.test(n)) return k; return "other"; };
// variant: generic hall words (salon, hall, صالة, هۆڵ) leave "living" and are tested after dining
const V=[];
for(const [k,a,b] of NEW){
  if(k==='living'){
    V.push(['living',L("liv|lounge|recep|family|sitting|majlis|oturma|misafir odası"),N("معيشة|استقبال|جلوس|مجلس|ديوان|ژووری دانیشتن|دیوەخان|میوانخانە")]);
  } else if(k==='dining'){
    V.push([k,a,b]);
    V.push(['living',L("salon|hall\\b"),N("صالة|هۆڵ")]);
  } else V.push([k,a,b]);
}
const extra=["Dining hall","صالة طعام","صالة الطعام","هۆڵی نانخواردن","Yemek salonu","Yemek odası","Salon","Hall","صالة","هۆڵ","Living / Dining","Living hall","Entrance hall","هۆڵی چوونەژوور","غرفة طعام","Dining room","Family hall","صالة جلوس","صالة استقبال","Misafir odası","ژووری میوان","غرفة النوم الرئيسية","حمام غرفة النوم","مطبخ تحضيري","Oturma odası","Çocuk odası","Hol","Antre"];
let diff=0;
for(const n of names){ const a=g(NEW,n), b=g(V,n); if(a!==b){diff++; console.log('CHANGED among the 69:',n,a,'->',b);} }
console.log('names in reader list:',names.length,'changed by the variant:',diff);
for(const n of extra) console.log(n.padEnd(24), 'reader:',g(NEW,n).padEnd(9),'variant:',g(V,n));
