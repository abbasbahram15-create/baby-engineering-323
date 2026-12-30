// Item 1: run the new names through roomTypeOf in the three GUEST modes.
const fs=require('fs'), path=require('path');
const {roomTypeOf,fold,hits,three,FINAL}=require('./lib.js');
const {N}=require('./names.js');
// names already used by the designer's tables (must not be repeated)
const old=new Set();
const {T}=(()=>{ const src=fs.readFileSync(path.join(FINAL,'roomtable.js'),'utf8'); const a=src.indexOf('const T=['); const guest=()=> 'living';
  return {T:eval(src.slice(a+8, src.indexOf('];',a)+1))}; })();
for(const [n] of T) old.add(fold(n));
{ const src=fs.readFileSync(path.join(FINAL,'..','recheck','rv_names.js'),'utf8'); const a=src.indexOf('const T=['); const T2=eval(src.slice(a+8, src.indexOf('];',a)+1)); for(const [n] of T2) old.add(fold(n)); console.log('old names: table',T.length,'second check',T2.length); }
{ const src=fs.readFileSync(path.join(FINAL,'..','c-roles','rt.js'),'utf8'); const a=src.indexOf('const names='); const n69=eval(src.slice(a+12, src.indexOf('];',a)+1)); for(const n of n69) old.add(fold(n)); console.log('reader names',n69.length); }
let dup=0; const seen=new Set();
for(const [n] of N){ const f=fold(n); if(old.has(f)){ dup++; console.log('DUPLICATE of an old name:',n); } if(seen.has(f)){ dup++; console.log('DUPLICATE inside my list:',n); } seen.add(f); }
const per={}; const rows=[];
for(const [n,exp,lang,freq,note] of N){
  const e=exp.split('|'); const t=three(n);
  per[lang]=per[lang]||{n:0,ok:0,miss:0,wrong:0};
  per[lang].n++;
  // judge on the recommended mode (living); note when the modes differ
  const got=t[0]; const good=e.includes(got);
  const modes=(t[0]===t[1]&&t[1]===t[2])?got:t.join('/');
  if(good) per[lang].ok++; else if(got==='other') per[lang].miss++; else per[lang].wrong++;
  if(!good||modes!==got) rows.push({k:good?'MODES':(got==='other'?'MISS ':'WRONG'),lang,freq,n,modes,exp,why:hits(n).join(', '),note});
}
console.log('names',N.length,'duplicates',dup);
for(const l of Object.keys(per)) console.log(l,JSON.stringify(per[l]));
for(const k of ['WRONG','MISS ','MODES']) for(const r of rows.filter(x=>x.k===k)) console.log(r.k,r.lang,r.freq,'|',r.n,'| got',r.modes,'| want',r.exp,'| hit:',r.why||'-','|',r.note);
