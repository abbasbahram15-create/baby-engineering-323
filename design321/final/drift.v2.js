// Reverse check: every word fragment the rule holds must appear in the shown table (roomwords.json), and the other way round.
const {W,STOP,JOIN}=require('./roomrule.js');
const J=require('../roomwords.json');
const plain=s=>s.replace(/\\b/g,'').replace(/\(\?![^)]*\)/g,'').replace(/\(\?:([^)]*)\)\?/g,'').replace(/\\\./g,'.').replace(/ \?/g,' ').replace(/(.)\?/g,'$1').trim();
let bad=0;
const keyOf={la:'latin',ar:'arabic',ku:'kurdish'};
for(const r of J.rows){ const k=r.key; const src=W[k]; if(!src){ console.log('NO RULE ROW FOR',k); bad++; continue; }
  for(const l of ['la','ar','ku']){ const rule=new Set((src[l]||[]).map(plain)); const shown=new Set(r[keyOf[l]].map(w=>w.replace(/^\+/,'')));
    for(const w of rule) if(!shown.has(w)){ console.log('IN RULE, NOT SHOWN:',k,l,JSON.stringify(w)); bad++; }
    for(const w of shown) if(!rule.has(w)){ console.log('SHOWN, NOT IN RULE (as its own entry):',k,l,JSON.stringify(w)); } } }
for(const k of Object.keys(W)) if(!J.rows.find(r=>r.key===k)){ console.log('RULE ROW NOT SHOWN:',k); bad++; }
for(const l of ['la','ar','ku']){ const rule=new Set((STOP[l]||[]).map(plain)); const shown=new Set(J.stop[keyOf[l]]);
  for(const w of rule) if(!shown.has(w)){ console.log('STOP IN RULE, NOT SHOWN:',l,w); bad++; }
  for(const w of shown) if(!rule.has(w)){ console.log('STOP SHOWN, NOT IN RULE:',l,w); bad++; } }
console.log('JOIN rule:',String(JOIN)); console.log('JOIN shown:',J.join.join(' | '));
console.log('drift problems:',bad);
