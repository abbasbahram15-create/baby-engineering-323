// the third check's 215 new names (finalcheck/rooms/names.js) through the rule; node try_new215.js [rule file] [-v]
const path=require('path'); const R=require(path.resolve(process.argv[2]||'./roomrule.js'));
const {N}=require('../finalcheck/rooms/names.js');
let ok=0,wr=0,mi=0; const out=[];
for(const [n,exp,lang,freq] of N){ const e=exp.split('|'); const g=R.roomTypeOf(n,'living'); if(e.includes(g)) ok++; else if(g==='other'){ mi++; out.push(' MISS  '+lang+' '+freq+' '+n+'  (want '+exp+')'); } else { wr++; out.push(' WRONG '+lang+' '+freq+' '+n+' -> '+g+'  (want '+exp+')'); } }
console.log('new names',N.length,'right',ok,'wrong type',wr,'no type',mi);
if(process.argv.includes('-v')) out.sort().reverse().forEach(x=>console.log(x));
