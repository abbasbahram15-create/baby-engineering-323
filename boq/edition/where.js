// where are these names still used in the BOQ build? usage: node where.js name1 name2 ...   (prints file:line per use, BOQ view of the sources)
const fs=require('fs'),path=require('path'); const D=path.join(__dirname,'..');
const bp=fs.readFileSync(D+'/build.py','utf8'); const drop=new Set((bp.match(/BOQ_DROP = \{([^}]*)\}/)||[,''])[1].match(/[\w.]+\.js/g)||[]);
const files=['shell.html','i18n.js','catalog.js','catalog_more.js','app.js','features.js','actions.js','qrlib.js','mreq_core.js','plan_core.js','walls_core.js','ifc_core.js'].concat(Array.from({length:30},(_,i)=>'features'+(i+2)+'.js')).filter(f=>!drop.has(f));
const MARK=/^[ \t]*(?:\/\/|\/\*|<!--)[ \t]*@(\{full|\{boq|\})[ \t]*(?:\*\/|-->)?[ \t]*$/;
const names=process.argv.slice(2);
for(const f of files){ const L=fs.readFileSync(D+'/'+f,'utf8').split('\n'); let inside=null;
  L.forEach((l,i)=>{ const m=l.match(MARK); if(m){ inside=m[1]==='}'?null:m[1].slice(1); return; } if(inside==='full') return;
    for(const n of names){ const re=new RegExp('(^|[^\\w$.])'+n.replace('$','\\$')+'(?![\\w$])'); if(re.test(l)){ const j=l.search(re); console.log(f+':'+(i+1)+' '+n+' | '+l.slice(Math.max(0,j-60),j+70).trim()); } } }); }
