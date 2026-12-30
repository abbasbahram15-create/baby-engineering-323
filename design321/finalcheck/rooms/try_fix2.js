// Second trial, on private COPIES only (the reference rule is read, never written).
// A  the simple joined-waw rule first suggested (space + waw + any letter)   -> is it safe?
// A2 the careful joined-waw rule alone (waw joined to a LISTED word)
// B  stair word "slm" as a whole word (start AND end), on top of the first trial
// C  "nwm" (sleep) as a whole word, alone on the designed rule
// D  children words only with a room word or as the whole name, alone on the designed rule
// E  first trial + B + D + two more joining words
const fs=require('fs'), path=require('path');
const FINAL=path.join(__dirname,'..','..','final');
const ORIG=fs.readFileSync(path.join(FINAL,'roomrule.js'),'utf8');
const TRY=fs.readFileSync(path.join(__dirname,'rule_try.js'),'utf8');
function variant(base,name,reps){ let s=base; for(const [a,b] of reps){ const i=s.indexOf(a); if(i<0||s.indexOf(a,i+1)>=0) throw new Error(name+': anchor not found exactly once: '+a); s=s.replace(a,()=>b); } const f=path.join(__dirname,'rule_'+name+'.js'); fs.writeFileSync(f,s); return require(f); }
const O=require(path.join(FINAL,'roomrule.js'));
const src=fs.readFileSync(path.join(FINAL,'roomtable.js'),'utf8'); const a0=src.indexOf('const T=[');
function table(R,label){ for(const G of ['living','bedroom','split']){ const guest=(en)=> G==='living'?'living':G==='bedroom'?'bedroom':(en?'bedroom':'living');
  const T=eval(src.slice(a0+8, src.indexOf('];',a0)+1)); const out=[]; for(const [n,e] of T){ const g=R.roomTypeOf(n,G); if(g!==e) out.push(n+' got '+g+' want '+e); } console.log(label+' | table '+G+': rows '+T.length+', failed '+out.length+(out.length?' :: '+out.join(' ; '):'')); } }
const s2=fs.readFileSync(path.join(FINAL,'..','recheck','rv_names.js'),'utf8'); const a2=s2.indexOf('const T=['); const T2=eval(s2.slice(a2+8, s2.indexOf('];',a2)+1));
function second(R,label){ let ok=0; const bad=[]; for(const [n,exp] of T2){ const e=exp.replace('?','').split('|'); const g=R.roomTypeOf(n,'living'); if(e.includes(g)) ok++; else bad.push(n+' -> '+g+' (want '+exp+')'); } console.log(label+' | second check (living): ok '+ok+' of '+T2.length+' :: '+bad.join(' ; ')); }
const {N}=require('./names.js');
function mine(R,label,list){ let ok=0,wr=0,mi=0; const still=[]; for(const [n,exp] of N){ const e=exp.split('|'); const g=R.roomTypeOf(n,'living'); if(e.includes(g)) ok++; else if(g==='other') mi++; else { wr++; still.push(n+' -> '+g); } } console.log(label+' | my 215 new names: right '+ok+', wrong type '+wr+', no type '+mi+(list?' :: still wrong: '+still.join(' ; '):'')); }
function probes(R,label,P){ console.log(label+' | probes (designed -> this variant; guest answer living):'); for(const n of P){ const x=O.roomTypeOf(n,'living'), y=R.roomTypeOf(n,'living'); console.log('    '+n.padEnd(30)+x.padEnd(9)+'-> '+y+(x!==y?'   *':'')); } }

const JRE_O=String.raw`const JRE=new RegExp("\\s(?:"+JOIN.map(fold).join("|")+")\\s|\\s*[+&/]\\s*");`;
// ---- A
{ const R=variant(ORIG,'A',[[JRE_O, String.raw`const JRE=new RegExp("\\s(?:"+JOIN.map(fold).join("|")+")\\s|\\s*[+&/]\\s*|\\sو(?=\\S)");`]]);
  table(R,'A simple joined waw'); second(R,'A simple joined waw'); probes(R,'A',['غرفة نوم وحمام','هول ومطبخ','هۆڵی وەرزش','صالة وطنية','قاعة وهول','هول وسطي','غرفة وسطى','مخزن وقود','هۆڵی وانە']); }
// ---- A2
{ const R=variant(ORIG,'A2',[[JRE_O, String.raw`const ALLAR=[]; for(const k in W){ for(const x of [...(W[k].ar||[]),...(W[k].ku||[]),...(W[k].start||[])]) ALLAR.push(fold(x)); }`+'\n'+String.raw`const JRE=new RegExp("\\s(?:"+JOIN.map(fold).join("|")+")\\s|\\s*[+&/]\\s*|\\sو(?=(?:ال)?(?:"+ALLAR.join("|")+"))");`]]);
  table(R,'A2 careful joined waw'); second(R,'A2 careful joined waw'); probes(R,'A2',['غرفة نوم وحمام','غرفة نوم وحمام داخلي','هول ومطبخ','صالة ومطبخ','مكتب ومخزن','غرفة نوم وبلكونة','هول وممر','طعام ومعيشة','هۆڵ وچێشتخانە','هۆڵی وەرزش','هول وسطي','مخزن وقود','مطبخ ومخزن','حمام ومرافق','غرفة والحمام']); }
// ---- B
const B_REP=[String.raw`ar:[],start:["درج","سلم","سلالم","ادراج"]`, String.raw`ar:[],start:["درج","سلم(?=$|[\\s)\\-/0-9٠-٩])","سلالم","ادراج"]`];
{ const R=variant(TRY,'B',[B_REP]);
  table(R,'B whole-word slm'); second(R,'B whole-word slm'); probes(R,'B',['شقة سلمان','غرفة سلمى','محل ابو سلمان','غرفة مسلم','السلم','سلم 2','سلم٢','بيت السلم','سلم الطوارئ','مخزن تحت السلم','السلالم','سلالم','الدرج','درج الطوارئ','مدرج','الادراج','بيت الدرج']); }
// ---- C
{ const R=variant(ORIG,'C',[[String.raw`ar:["نوم","منام","أطفال","ماستر","خادمة"]`, String.raw`ar:["منام","أطفال","ماستر","خادمة"],start:["نوم(?=$|[\\s)\\-/0-9٠-٩])"]`]]);
  table(R,'C whole-word nwm'); second(R,'C whole-word nwm'); probes(R,'C',['نۆمی دووەم','پارکینگی نۆمی یەکەم','ژووری مۆلیدە نۆمی ژێرزەمین','غرفة نوم','غرفة النوم','غرف النوم','غرفة نوم2','غرفة نوم رئيسية','غرفة نوم (1)','غرفة للنوم','جناح النوم','غرفةنوم']); }
// ---- D
const D_REP=[
 [String.raw`"nursery","kid","child","baby","maid"`, String.raw`"nursery","kid(?:s|['’]s)?(?: ?room| ?\\d|$)","child(?:ren)?(?:['’]?s)?(?: ?room| ?\\d|$)","bab(?:y|ies)(?:['’]?s)?(?: ?room| ?\\d|$)","maid"`],
 [String.raw`"منام","أطفال","ماستر"`, String.raw`"منام","غرفة? ?(?:ال)?أطفال","^(?:ال)?أطفال ?[0-9٠-٩]*$","ماستر"`],
 [String.raw`"خەوتن","منداڵ","کارەکەر"`, String.raw`"خەوتن","ژوو?ری منداڵ","^منداڵ(?:ان)? ?[0-9٠-٩]*$","کارەکەر"`]];
const D_PROBES=['عيادة الاطفال','رياض الاطفال','روضة الاطفال','العاب الاطفال','مسبح الاطفال','غرفة الاطفال','غرفة أطفال 2','غرف الاطفال','اطفال','الاطفال 1','غرفة نوم اطفال','پزیشکی منداڵان','باخچەی منداڵان','یاریگای منداڵان','ژووری منداڵان','ژووری منداڵ ٢','منداڵان','Kids play area','Kidney dialysis','Kids room','Kids','Kids 2',"Kid's room","Children's room",'Childrens room','Child room','Baby room','Baby changing room','Kids pool','Childcare',"Children's play area",'Nursery class','Kids bedroom','Master control room'];
{ const R=variant(ORIG,'D',D_REP); table(R,'D children words with a room word'); second(R,'D children words with a room word'); probes(R,'D',D_PROBES); }
// ---- E
{ const R=variant(TRY,'E',[B_REP,...D_REP,[String.raw`"مناڵ","ماستەر"]`, String.raw`"ژوو?ری مناڵ","ماستەر"]`],[String.raw`const JOIN=["with","and","ve","ile","مع","و","لەگەڵ"];`, String.raw`const JOIN=["with","and","ve","ile","مع","و","لەگەڵ","لە گەڵ","w"];`]]);
  table(R,'E all together'); second(R,'E all together'); mine(O,'designed rule'); mine(require('./rule_try.js'),'first trial'); mine(R,'E all together',true);
  probes(R,'E',['ژووری نوستن لە گەڵ حەمام','Bedroom w bath','Bedroom w/ bath','ژووری مناڵان','غرفة نوم وحمام','Room with bathroom','شقة سلمان','عيادة الاطفال','نۆمی دووەم','غرفة المشرفة','صالة الصلاة','هول','Kitchen','حمام']); }
