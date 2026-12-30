const fs=require('fs');
const {roomTypeOf}=require('./roomrule.js');
const src=fs.readFileSync(__dirname+'/../c-roles/rt.js','utf8');
const L=s=>new RegExp("(?:^|[^a-zğüşıöç])(?:"+s+")","i"), N=s=>new RegExp(s);
const NEW=eval(src.slice(src.indexOf('const NEW=')+10, src.indexOf('];',src.indexOf('const NEW='))+1));
const names69=eval(src.slice(src.indexOf('const names=')+12, src.indexOf('];',src.indexOf('const names='))+1));
const g=(T,n)=>{ n=String(n||""); for(const [k,a,b] of T) if(a.test(n)||b.test(n)) return k; return "other"; };
let ch=[];
for(const n of names69){ const a=g(NEW,n), b=roomTypeOf(n,process.argv[2]||'living'); if(a!==b) ch.push(n+': '+a+' -> '+b); }
console.log('reader 69 names; changed by the final rule ('+(process.argv[2]||'living')+'):',ch.length); ch.forEach(c=>console.log('   '+c));
