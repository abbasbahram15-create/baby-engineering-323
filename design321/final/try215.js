const fs=require('fs');
const {roomTypeOf}=require('./roomrule.js');
const src=fs.readFileSync(__dirname+'/../recheck/rv_names.js','utf8');
const a=src.indexOf('const T=[');
const T=eval(src.slice(a+8, src.indexOf('];',a)+1));
const G=process.argv[2]||'living';
let ok=0,wrong=0,miss=0; const out=[];
for(const [n,exp] of T){
  const got=roomTypeOf(n,G); const e=exp.replace('?','').split('|');
  const good=e.includes(got);
  if(good) ok++; else if(got==='other'){ miss++; out.push(' MISS  '+n.padEnd(30)+' got '+got.padEnd(9)+' want '+exp); } else { wrong++; out.push(' WRONG '+n.padEnd(30)+' got '+got.padEnd(9)+' want '+exp); }
}
console.log('guest='+G,'names',T.length,'ok',ok,'wrong type',wrong,'missed (Other)',miss);
out.forEach(x=>console.log(x));
