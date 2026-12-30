const fs=require('fs');
const src=fs.readFileSync('catalog.js','utf8')+fs.readFileSync('app.js','utf8')+fs.readFileSync('actions.js','utf8');
eval(fs.readFileSync('catalog.js','utf8')+";global.CAT=CATALOG;global.SURFX=SURF;global.RT=ROOM_TYPES;global.OD=OPT_DEFS;global.CD=CONS_DEFS;");
const set=new Set();
CAT.forEach(c=>{set.add(c.name);set.add(c.trade)});
Object.values(SURFX).forEach(s=>set.add(s.label)); Object.values(RT).forEach(r=>set.add(r.label)); Object.values(OD).forEach(o=>set.add(o.label)); CD.forEach(r=>{set.add(r[0]);set.add(r[2])});
fs.writeFileSync('../strings_catalog.txt',[...set].join('\n'));
// UI strings: text between > and < in html fragments, plus toast/title/label/message strings
const ui=new Set();
const re=/(["'])((?:(?!\1)[^\\\n]|\\.)*)\1/g; let m;
while((m=re.exec(src))){ let s=m[2]; if(!/[A-Za-z]{3}/.test(s)) continue; if(/^[a-z][A-Za-z0-9_-]*$/.test(s)) continue; if(/[{}();=]|\bclass=|data-|<\/?[a-z]/.test(s)&&!/>[^<]*[A-Za-z]{3}[^<]*</.test(s)) { continue; }
  const parts=s.split(/<[^>]*>/).map(x=>x.trim()).filter(x=>/[A-Za-z]{3}/.test(x)&&!/[{}=]/.test(x));
  parts.forEach(p=>{ if(!set.has(p)) ui.add(p); }); }
fs.writeFileSync('../strings_ui.txt',[...ui].join('\n'));
console.log(set.size, ui.size);
