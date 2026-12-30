// Append the findings of one file (an array of objects, or {progress}) to ../rooms.jsonl, one JSON object per line.
const fs=require('fs'), path=require('path');
const out=path.join(__dirname,'..','rooms.jsonl');
const list=require(path.resolve(process.argv[2]));
for(const f of list){
  if(!f.progress){ for(const k of ['severity','where','problem','evidence','suggestedFix']) if(typeof f[k]!=='string'||!f[k]) throw new Error('missing '+k+' in '+JSON.stringify(f).slice(0,80)); if(!['high','medium','low'].includes(f.severity)) throw new Error('bad severity'); }
  fs.appendFileSync(out, JSON.stringify(f)+'\n');
}
console.log('appended',list.length,'lines; file now has',fs.readFileSync(out,'utf8').trim().split('\n').length,'lines');
