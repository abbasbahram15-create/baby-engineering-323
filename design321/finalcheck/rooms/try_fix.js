// Trial of the suggested corrections on a private COPY of the rule (the reference file is not touched).
// It answers one question: do the corrections keep the designer's 142-row table and the 215 second-check names right?
const fs=require('fs'), path=require('path');
const FINAL=path.join(__dirname,'..','..','final');
let s=fs.readFileSync(path.join(FINAL,'roomrule.js'),'utf8');
const rep=(a,b)=>{ const i=s.indexOf(a); if(i<0||s.indexOf(a,i+1)>=0) throw new Error('anchor not found exactly once: '+a); s=s.replace(a,()=>b); };
// 1 fold: Kurdish h typed as U+06BE, hamza on waw, one waw for two
rep(".replace(/ۆ/g,'و').replace(/ڵ/g,'ل').replace(/ڕ/g,'ر')", ".replace(/ۆ/g,'و').replace(/ڵ/g,'ل').replace(/ڕ/g,'ر').replace(/\\u06BE/g,'ه').replace(/ؤ/g,'و').replace(/وو/g,'و')");
// 2 Arabic WC words: article, plural, alone; swimming pool with the article
rep('"حمام(?! ?سباح)"','"حمام(?!(?:ات)? ?(?:ال)?سباح)"');
rep('"دورة مياه"','"دور(?:ة|ات) (?:ال)?مياه"');
rep('"مرافق صحية"','"مرافق(?![يوة])","مراحيض","مغسلة","مجموعة صحية","مجاميع صحية"');
// 3 short Arabic words only at the start of a word
rep('ar:["درج","سلم","سلالم"]','ar:[],start:["درج","سلم","سلالم","ادراج"]');
rep('ar:["شرفة","بلكون","بالكون","تراس","طارمة"]','ar:["بلكون","بالكون","تراس","تيراس","طارمة"],start:["شرفة","شرفات"]');
rep('ar:["معيشة","استقبال","جلوس","مجلس","ديوان"]','ar:["معيشة","استقبال","جلوس","مجلس(?! ?(?:ال)?ادار)"],start:["ديوان"]');
// 4 Kurdish everyday forms
rep('"منداڵ","کارەکەر"]','"منداڵ","کارەکەر","مناڵ","ماستەر"]');
// 5 Latin beginnings
rep('la:["kit","pantry","cook","mutfak","kiler"]','la:["kitch","kit\\\\b","pantry","cook","mutfa[kg]","kiler"]');
rep('"antre",','"antre\\\\b",');
// 6 more stop words
rep('"sergi"]','"sergi","assembly","exam","fitness","games","function","party","lift","elevator","çok amaçlı","nikah","oyun","namaz","ibadet","sinema"]');
rep('"محاضر"]','"محاضر","صلاة","مصلى","عمليات","ولادة","طوارئ","امتحان","احتفالات","اعراس","العاب","متعددة"]');
rep('"نوێژ"]','"نوێژ","بۆنە","شایی","تاقیکردنەوە","نەشتەرگەری","لەشجوانی","پێشانگە","سیمینار"]');
// 7 joining: و joined to a listed word; dash and comma; after with / مع / لەگەڵ / ile nothing behind is read
rep('const JRE=new RegExp("\\\\s(?:"+JOIN.map(fold).join("|")+")\\\\s|\\\\s*[+&/]\\\\s*");',
 'const ALLAR=[]; for(const k in W){ for(const x of [...(W[k].ar||[]),...(W[k].ku||[]),...(W[k].start||[])]) ALLAR.push(fold(x)); }\n'+
 'const JRE=new RegExp("\\\\s(?:"+JOIN.map(fold).join("|")+")\\\\s|\\\\s*[+&/]\\\\s*|\\\\sو(?=(?:ال)?(?:"+ALLAR.join("|")+"))|\\\\s-\\\\s|[,،]\\\\s");');
rep('const n=fold(name); if(!n) return "other";','const n=fold(String(name==null?"":name).replace(/نۆم/g,"نۆ§م")); if(!n) return "other";');
rep('if(a!=="other") return a; }','if(a!=="other") return a; if(/^\\s(?:with|مع|لهگهل|ile)\\s$/.test(m[0])) return "other"; }');
fs.writeFileSync(path.join(__dirname,'rule_try.js'),s);
const A=require(path.join(FINAL,'roomrule.js')), B=require('./rule_try.js');
// (a) the designer's table, three answers
const src=fs.readFileSync(path.join(FINAL,'roomtable.js'),'utf8'); const a0=src.indexOf('const T=[');
for(const G of ['living','bedroom','split']){ const guest=(en)=> G==='living'?'living':G==='bedroom'?'bedroom':(en?'bedroom':'living');
  const T=eval(src.slice(a0+8, src.indexOf('];',a0)+1)); let bad=0; for(const [n,e] of T){ const g=B.roomTypeOf(n,G); if(g!==e){ bad++; console.log('  TABLE FAIL',G,n,'got',g,'want',e); } } console.log('table',G,'rows',T.length,'failed',bad); }
// (b) the 215 names of the second check
{ const s2=fs.readFileSync(path.join(FINAL,'..','recheck','rv_names.js'),'utf8'); const a=s2.indexOf('const T=['); const T2=eval(s2.slice(a+8, s2.indexOf('];',a)+1));
  for(const G of ['living','bedroom','split']){ let ok=0; const bad=[]; for(const [n,exp] of T2){ const e=exp.replace('?','').split('|'); const g=B.roomTypeOf(n,G); if(e.includes(g)) ok++; else bad.push(n+' -> '+g+' (want '+exp+')'); } console.log('second check',G,'ok',ok,'of',T2.length,(G==='living'?bad.join(' ; '):'')); } }
// (c) my 215 new names
{ const {N}=require('./names.js'); const cnt=R=>{ let ok=0,wr=0,mi=0; for(const [n,exp] of N){ const e=exp.split('|'); const g=R.roomTypeOf(n,'living'); if(e.includes(g)) ok++; else if(g==='other') mi++; else wr++; } return 'right '+ok+', wrong type '+wr+', no type '+mi; };
  console.log('my 215 names, rule as designed :',cnt(A)); console.log('my 215 names, with the corrections:',cnt(B));
  const still=[]; for(const [n,exp] of N){ const e=exp.split('|'); const g=B.roomTypeOf(n,'living'); if(!e.includes(g)&&g!=='other') still.push(n+' -> '+g); } console.log('still a wrong type:',still.join(' ; ')); }
// (d) probes: before -> after
const P=['غرفة نوم وحمام','هول ومطبخ','مكتب ومخزن','هول وسطي','هۆڵی وەرزش','صالة ولادة','حمام ومرافق','هۆڵ وچێشتخانە','غرفة مع حمام','Shop with WC','Room with bathroom','Master bedroom with bathroom','Block A / Bathroom','غرفة نوم - حمام','Bedroom-Bathroom','Bed, bath','غرفة المشرفة','مكتب المشرفة','شرفة خلفية','الشرفة','غرفة مسلم','شقة سلمان','مدرج','الدرج الخارجي','مخزن تحت السلم','نەردیوان','ديوانية','الديوانية','مجلس الادارة','نۆمی دووەم','پارکینگی نۆمی یەکەم','غرفة النوم','غرف النوم','ژووری نووستن','نوسینگە','چونە ژوورەوە','هۆڵی کۆبونەوە','ھۆڵ','ژووری مناڵان','ژووری ماستەر','مرافق','المرافق الصحية','غرفة المرافقين','دورة المياه','دورات مياه','مراحيض','مجاميع صحية','حمام السباحة','حمامات السباحة','حمامات','Kitaplık','Kit','Kitchenette','Antrenman salonu','Antre','Amerikan mutfağı','Ofis mutfağı','صالة الصلاة','صالة العمليات','Assembly hall','Lift hall','Çok amaçlı salon','هۆڵی بۆنەکان','هۆڵ','صالة'];
console.log('probes: as designed -> with the corrections');
for(const n of P){ const x=A.roomTypeOf(n,'living'), y=B.roomTypeOf(n,'living'); console.log('  '+n.padEnd(30)+x.padEnd(9)+' -> '+y+(x!==y?'   *':'')); }
