// Read-only: loads the built translator of 3.2 (i18n.built.js) in a sandbox and runs the Kurdish date texts through it.
const fs=require('fs'), vm=require('vm');
const src=fs.readFileSync(process.argv[2],'utf8');
function run(lang,nums,texts){
  const store={bios_lang:lang,bios_nums:nums?'1':'0'};
  const sb={localStorage:{getItem:k=>store[k]===undefined?null:store[k],setItem:(k,v)=>{store[k]=String(v)}},document:{},console,MutationObserver:function(){}};
  vm.createContext(sb);
  vm.runInContext(src+"\n;globalThis.__T=T; globalThis.__NUMISH=NUMISH; globalThis.__toAr=toArDigits; globalThis.__LANG=LANG; globalThis.__NUMS=NUMS; globalThis.__dl=dateLocale();",sb);
  return {LANG:sb.__LANG,NUMS:sb.__NUMS,dateLocale:sb.__dl,rows:texts.map(t=>({src:t,numish:sb.__NUMISH.test(t),out:sb.__T(t)}))};
}
const eight=['3/12/2026','3/12','3/12 07:01','28/11','28/11 – 4/12/2026','28/11 - 4/12/2026','12/26','1/27','07:01'];
const sentences=['Updated 3/12/2026','Updated 3/12','Updated 3/12 07:01','Updated 28/11 – 4/12/2026','Updated 12/26','Updated 07:01',
 'نوێکراوە 3/12/2026','کۆتایی پلانکراو: 17/4/2027','Erbil · کۆتایی پلانکراو: 17/4/2027','Issued 3/12/2026','joined 3/12/2026','@ali · 3/12 07:01',
 'Block A · 3/12 07:01','3/12/2026 → 10/12/2026','Plaster · 3/12/2026 → 10/12/2026 · 12 days','Planned · 12/26 · IQD 1,250,000','12/26 · IQD 1,250,000',
 'Answer text (ali, 3/12/2026)','v1.2 · 3/12/2026 · @ali','5 · 3/12/2026','3/12/2026 07:01','2026-12-03','2026-11-28 → 2026-12-04','Dec 3, 2026','28 Sat','Nov 28 – Dec 4, 2026','Dec 26'];
for(const lang of ['ckb','ar']) for(const nums of [false,true]){
  const r=run(lang,nums,eight.concat(sentences));
  console.log('\n=== lang='+r.LANG+' NUMS='+r.NUMS+' dateLocale()='+r.dateLocale+' ===');
  for(const x of r.rows) console.log((x.numish?'[NUMISH] ':'          ')+JSON.stringify(x.src)+'  ->  '+JSON.stringify(x.out)+(x.out===x.src?'   (unchanged)':''));
}
// my own copies of the two rules, as the task asks
const AR_DIG="٠١٢٣٤٥٦٧٨٩";
function toArDigits(s){ return s.replace(/(\d)[.](?=\d)/g,"$1٫").replace(/(\d),(?=\d)/g,"$1٬").replace(/\d/g,d=>AR_DIG[d]); }
const NUMISH = /^[\s\d.,:%×x+\-−=≈$€()\/·Ø²³#]*$/;
console.log('\n=== own copies: NUMISH + toArDigits ===');
for(const t of eight.concat(['Updated 3/12/2026'])) console.log(JSON.stringify(t),'NUMISH=',NUMISH.test(t),'toArDigits=',JSON.stringify(toArDigits(t)));
console.log('dash in NUMISH class: U+'+'−'.codePointAt(0).toString(16), '| en dash U+2013 in class?', NUMISH.test('–'));
