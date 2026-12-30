const fs=require('fs');
const dict=new Set(fs.readFileSync('dict.txt','utf8').split('\n').map(l=>l.split('|')[0].trim()));
const src=fs.readFileSync('features.js','utf8')+fs.readFileSync('features2.js','utf8')+fs.readFileSync('features3.js','utf8')+fs.readFileSync('app.js','utf8')+fs.readFileSync('actions.js','utf8');
const out=new Set(); const re=/(["'])((?:(?!\1)[^\\\n]|\\.)*)\1/g; let m;
while((m=re.exec(src))){ const s=m[2]; if(!/[A-Za-z]{3}/.test(s)) continue; if(/^[a-z][A-Za-z0-9_-]*$/.test(s)) continue;
  s.split(/<[^>]*>/).map(x=>x.trim()).filter(x=>/[A-Za-z]{3}/.test(x)&&!/[{}=;]|^#|^\.|^https?:|data-|\(\)|=>/.test(x)).forEach(x=>{ if(!dict.has(x)) out.add(x); }); }
fs.writeFileSync('../new_strings.txt',[...out].join('\n')); console.log(out.size);
