// the first reader's 69 names: his proposed rule (c-roles/rt.js) against the final rule v3
const fs=require('fs');
const src=fs.readFileSync(__dirname+'/../c-roles/rt.js','utf8');
const cut=src.split('\n').filter(l=>!/^let ch=0|^console\.log\("changed"/.test(l)).join('\n');
const m={exports:{}};
new Function('module','require',cut+'\nmodule.exports={names,newG,oldG};')(m,require);
const {names,newG,oldG}=m.exports;
const {roomTypeOf}=require('./roomrule.js');
for(const mode of ['living','bedroom','split']){
  const diff=[]; for(const n of names){ const a=newG(n), b=roomTypeOf(n,mode); if(a!==b) diff.push(n+': reader '+a+' -> final '+b+' (3.2 gives '+oldG(n)+')'); }
  console.log(mode,'names',names.length,'differ from the reader\'s rule:',diff.length); diff.forEach(x=>console.log('   '+x));
}
