// Reverse check (version 3): every entry the rule holds must be covered by at least one SHOWN word of the same row
// (roomwords.json), so the owner and the builder see every word the rule reads. The other direction (every shown word
// gives its row's type) is checked by mkroomwords.js.
const {W,STOP,WITH,AND,fold}=require('./roomrule.js');
const J=require('../roomwords.json');
const plain=x=>/^[\p{L} ]+$/u.test(x);
const kuFold=x=>plain(x)?fold(x).replace(/ه(?=\S)/g,'ه ?'):fold(x);
const LB="(?:^|[^a-z0-9])", AB="(?:^|[\\s(\\-/])(?:ال)?";
const re={la:e=>new RegExp(LB+"(?:"+fold(e)+")"), ar:e=>new RegExp(fold(e)), ku:e=>new RegExp(kuFold(e)), start:e=>new RegExp(AB+"(?:"+fold(e)+")")};
let bad=0, n=0;
for(const k of Object.keys(W)){ const row=J.rows.find(r=>r.key===k); if(!row){ console.log('RULE ROW NOT SHOWN:',k); bad++; continue; }
  const shown=[...row.latin,...row.arabic,...row.kurdish].map(w=>fold(w.replace(/^\+/,'')));
  for(const l of ['la','ar','ku','start']) for(const e of (W[k][l]||[])){ n++;
    // entries that only match a whole name with a number ("^أطفال 2$") are covered by the plain word alone
    const r=re[l](e); if(!shown.some(s=>r.test(s))){ console.log('IN RULE, NOT SHOWN:',k,l,JSON.stringify(e)); bad++; } } }
for(const r of J.rows) if(!W[r.key]){ console.log('SHOWN ROW WITHOUT A RULE ROW:',r.key); bad++; }
const keyOf={la:'latin',ar:'arabic',ku:'kurdish'};
for(const l of ['la','ar','ku']){ const shown=J.stop[keyOf[l]].map(fold);
  for(const e of STOP[l]){ n++; const r=new RegExp(l==='la'?LB+"(?:"+fold(e)+")":fold(e)); if(!shown.some(s=>r.test(s))){ console.log('STOP IN RULE, NOT SHOWN:',l,e); bad++; } }
  for(const s of J.stop[keyOf[l]]){ const f=fold(s); if(!STOP[l].some(e=>new RegExp(l==='la'?LB+"(?:"+fold(e)+")":fold(e)).test(f))){ console.log('STOP SHOWN, NOT IN RULE:',l,s); bad++; } } }
const shownJoin=[...J.join.with,...J.join.and];
for(const w of [...WITH,...AND]) if(!shownJoin.includes(w)&&w!=='w'&&w!=='لە گەڵ'){ console.log('JOIN IN RULE, NOT SHOWN:',w); bad++; }
for(const w of shownJoin) if(![...WITH,...AND].includes(w)){ console.log('JOIN SHOWN, NOT IN RULE:',w); bad++; }
console.log('rule entries checked:',n,' drift problems:',bad);
