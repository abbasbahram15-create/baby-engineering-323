// Today's rule (boq/catalog.js 535-551, read as text) against the new rule: names that are right today and wrong after.
const fs=require('fs'), path=require('path');
const {roomTypeOf}=require('./lib.js');
const {N}=require('./names.js');
const src=fs.readFileSync(path.join(__dirname,'..','..','..','boq','catalog.js'),'utf8').split('\n').slice(534,551);
const OLD=[];
for(const l of src){ const m=/^\s*(\w+):\{label:"[^"]*", re:\/(.*?)\/(i?), tpl:/.exec(l); if(m&&m[1]!=='other') OLD.push([m[1],new RegExp(m[2],m[3])]); }
console.log('old rows in order:',OLD.map(x=>x[0]).join(', '));
const old=n=>{ for(const [k,re] of OLD) if(re.test(n||'')) return k; return 'other'; };
let oOk=0,nOk=0; const reg=[], fixed=[];
for(const [n,exp] of N){ const e=exp.split('|'); const o=old(n), w=roomTypeOf(n,'living'); if(e.includes(o)) oOk++; if(e.includes(w)) nOk++; if(e.includes(o)&&!e.includes(w)) reg.push(n+': today '+o+' -> new '+w+' (expected '+exp+')'); }
console.log('215 new names: right today',oOk,', right with the new rule',nOk);
console.log('right today, not right with the new rule:',reg.length); reg.forEach(x=>console.log('   '+x));
// names with two room words: today -> new (expected = the first room, as the paper promises)
const P=[['غرفة نوم وحمام','bedroom'],['غرفة نوم - حمام','bedroom'],['غرفة نوم، حمام','bedroom'],['غرفة نوم (حمام داخلي)','bedroom'],['غرفة نوم بحمام','bedroom'],['غرفة نوم مع حمام','bedroom'],
 ['Bedroom-Bathroom','bedroom'],['Bed, bath','bedroom'],['Bedroom w bath','bedroom'],['Bedroom with bathroom','bedroom'],['Family bedroom','bedroom'],['Terrace kitchen','kitchen'],
 ['Room with bathroom','other'],['Shop with WC','other'],['Shop with store','other'],['غرفة مع حمام','other'],['محل مع حمام','other'],['Kids play area','other'],['Kidney dialysis','other'],['Retail store','other'],['Study hall','other']];
console.log('two-word names: today -> new (expected)');
for(const [n,e] of P){ const o=old(n), w=roomTypeOf(n,'living'); const mark=(o!==w)?'  [stored room typed '+o+' by today\'s rule would get the Check type mark -> '+w+']':''; console.log('   '+n.padEnd(26),o.padEnd(9),'->',w.padEnd(9),'('+e+')'+((o===e&&w!==e)?'  WORSE':'')+((o!==e&&w===e)?'  better':'')+mark); }
